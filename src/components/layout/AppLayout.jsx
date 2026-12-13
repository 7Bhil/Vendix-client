import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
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
  ChevronUp,
} from "lucide-react";
import OfflineSyncBadge from "../dashboard/OfflineSyncBadge";
import { useAuth } from "../../context/AuthContext.jsx";
import { commerceService, notificationsService } from "../../api/services.js";
import {
  enableWebPushNotifications,
  isWebPushSupported,
} from "../../utils/pushNotifications.js";
import { connectSseStream } from "../../utils/sseClient.js";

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
    name: "Registre & Résultat",
    shortName: "Registre",
    path: "/app/ledger",
    icon: Calculator,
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
  const [openDropupGroup, setOpenDropupGroup] = useState(null);
  const [bellRingTick, setBellRingTick] = useState(0);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushStatus, setPushStatus] = useState(() => {
    if (!isWebPushSupported()) return "unsupported";
    return Notification.permission === "granted" ? "subscribed" : Notification.permission;
  });
  const [isEnablingPush, setIsEnablingPush] = useState(false);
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
    setOpenDropupGroup(null);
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
    if (!openDropupGroup) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenDropupGroup(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openDropupGroup]);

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

  const prevUnreadCountRef = useRef(0);

  useEffect(() => {
    let active = true;
    const loadNotifs = () => {
      notificationsService
        .getAll()
        .then((list) => {
          if (active && Array.isArray(list)) {
            const nextUnread = list.filter((n) => !n.is_read).length;
            if (nextUnread > prevUnreadCountRef.current) {
              setBellRingTick((t) => t + 1);
            }
            prevUnreadCountRef.current = nextUnread;
            setNotifications(list);
            setUnreadCount(nextUnread);
          }
        })
        .catch(() => {});
    };

    loadNotifs();
    const closeSse = connectSseStream("/notifications/stream", {
      onEvent: (payload) => {
        setBellRingTick((t) => t + 1);
        loadNotifs();
        window.dispatchEvent(
          new CustomEvent("vendix:support-update", { detail: payload }),
        );
      },
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadNotifs();
      }
    };
    const handleOnline = () => {
      loadNotifs();
    };
    const handleSwMessage = (event) => {
      if (event?.data?.type === "VENDIX_PUSH_RECEIVED") {
        setBellRingTick((t) => t + 1);
        loadNotifs();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);
    navigator.serviceWorker?.addEventListener("message", handleSwMessage);

    return () => {
      active = false;
      closeSse();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
      navigator.serviceWorker?.removeEventListener("message", handleSwMessage);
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

  // Regroupement mobile : 4 onglets fluides avec dropup déployable
  const mobileBottomTabs = [
    ...(!isSeller
      ? [
          {
            id: "dashboard",
            label: "Accueil",
            icon: LayoutDashboard,
            path: "/app/dashboard",
          },
        ]
      : []),
    {
      id: "caisse",
      label: "Caisse",
      icon: ShoppingCart,
      path: "/app/sales/new",
    },
    {
      id: "catalogue",
      label: "Catalogue",
      icon: Package,
      groupTitle: "Catalogue & Clients",
      items: [
        ...NAVIGATION_ITEMS.filter(
          (i) =>
            ["/app/products", "/app/stock", "/app/customers"].includes(i.path) &&
            (!isSeller || i.sellerAccess)
        ),
        ...SECONDARY_NAVIGATION_ITEMS.filter(
          (i) => i.path === "/app/suppliers" && (!isSeller || i.sellerAccess)
        ),
      ],
    },
    {
      id: "gestion",
      label: "Gestion",
      icon: MoreHorizontal,
      groupTitle: "Gestion & Finances",
      items: SECONDARY_NAVIGATION_ITEMS.filter(
        (i) => i.path !== "/app/suppliers" && (!isSeller || i.sellerAccess)
      ),
    },
  ].filter((tab) => !tab.items || tab.items.length > 0);

  const activeMobileTabId =
    openDropupGroup ||
    mobileBottomTabs.find((tab) =>
      tab.path
        ? isCurrent(tab.path)
        : tab.items?.some((sub) => isCurrent(sub.path))
    )?.id ||
    mobileBottomTabs[0]?.id;

  const activeDropupTab = mobileBottomTabs.find(
    (tab) => tab.id === openDropupGroup && tab.items?.length > 0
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

            {/* Bouton Notifications avec animation Bell Ring */}
            <button
              type="button"
              onClick={() => {
                setBellRingTick((t) => t + 1);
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
              <span
                key={bellRingTick}
                className={
                  unreadCount > 0
                    ? "inline-flex animate-bell-ring text-vendix-brand"
                    : bellRingTick > 0
                      ? "inline-flex animate-bell-ring-once"
                      : "inline-flex"
                }
              >
                <Bell size={17} />
              </span>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
                  <span className="absolute inset-0 rounded-full bg-rose-400 animate-ping opacity-60" />
                  <span className="relative">{unreadCount}</span>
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
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">Notifications</p>
                  {pushStatus === "subscribed" ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Push actif
                    </span>
                  ) : pushStatus !== "unsupported" && pushStatus !== "denied" ? (
                    <button
                      type="button"
                      disabled={isEnablingPush}
                      onClick={async () => {
                        setIsEnablingPush(true);
                        try {
                          const res = await enableWebPushNotifications();
                          setPushStatus(res.status);
                        } catch {
                          setPushStatus("error");
                        } finally {
                          setIsEnablingPush(false);
                        }
                      }}
                      className="rounded-full bg-vendix-brand/10 px-2.5 py-0.5 text-[10px] font-bold text-vendix-brand transition hover:bg-vendix-brand/20 disabled:opacity-50"
                    >
                      {isEnablingPush ? "Activation..." : "Activer hors-app"}
                    </button>
                  ) : null}
                </div>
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

      {/* Dropup mobile déployable ancré au-dessus de la barre */}
      <AnimatePresence>
        {activeDropupTab && (
          <motion.div
            key="mobile-dropup-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 md:hidden print:hidden"
            onClick={() => setOpenDropupGroup(null)}
          >
            <div className="absolute inset-0 bg-slate-950/25 backdrop-blur-[2px]" />
            <motion.div
              key={activeDropupTab.id}
              initial={{ opacity: 0, y: 16, scaleY: 0.88 }}
              animate={{ opacity: 1, y: 0, scaleY: 1 }}
              exit={{ opacity: 0, y: 12, scaleY: 0.9 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              style={{ transformOrigin: "bottom center" }}
              className="fixed bottom-[5.25rem] left-4 right-4 mx-auto max-w-sm rounded-3xl border border-slate-200/80 bg-white/95 p-2 shadow-2xl shadow-slate-900/15 backdrop-blur-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-1 flex items-center justify-between px-3 pt-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {activeDropupTab.groupTitle}
                </p>
                <button
                  type="button"
                  onClick={() => setOpenDropupGroup(null)}
                  aria-label="Fermer le menu"
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="space-y-1">
                {activeDropupTab.items.map((item, idx) => {
                  const Icon = item.icon;
                  const active = isCurrent(item.path);
                  return (
                    <motion.div
                      key={item.path}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: idx * 0.03,
                        type: "spring",
                        stiffness: 440,
                        damping: 28,
                      }}
                    >
                      <Link
                        to={item.path}
                        onClick={() => setOpenDropupGroup(null)}
                        className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition ${
                          active
                            ? "bg-vendix-brand/10 text-vendix-brand"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            active
                              ? "bg-vendix-brand text-white shadow-xs"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Icon size={16} />
                        </span>
                        <span className="truncate">{item.name}</span>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barre de navigation basse flottante en pilule avec Liquid Tab et icône surélevée */}
      <div className="fixed bottom-3 left-0 right-0 z-40 px-4 md:hidden print:hidden pointer-events-none">
        <nav
          aria-label="Navigation principale mobile"
          className="mx-auto max-w-sm pointer-events-auto grid h-16 items-center rounded-full border border-slate-200/80 bg-white/95 px-2 shadow-xl shadow-slate-900/10 backdrop-blur-xl"
          style={{ gridTemplateColumns: `repeat(${mobileBottomTabs.length}, minmax(0, 1fr))` }}
        >
          {mobileBottomTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeMobileTabId === tab.id;
            const isGroup = Boolean(tab.items);
            const isGroupOpen = openDropupGroup === tab.id;

            const innerContent = (
              <>
                {isActive && (
                  <motion.div
                    layoutId="vendix-client-liquid-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 30, mass: 0.8 }}
                    className="absolute inset-x-1.5 inset-y-1.5 rounded-full bg-vendix-brand/10"
                  />
                )}
                <div
                  className={`relative z-10 flex flex-col items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isActive ? "-translate-y-2.5" : "translate-y-0"
                  }`}
                >
                  <div
                    className={`flex items-center justify-center rounded-full transition-all duration-300 ${
                      isActive
                        ? "h-11 w-11 bg-vendix-brand text-white shadow-lg shadow-vendix-brand/30 ring-4 ring-white"
                        : "h-8 w-8 text-slate-400"
                    }`}
                  >
                    <Icon size={isActive ? 19 : 18} />
                  </div>
                  <div className="mt-0.5 flex items-center gap-0.5">
                    <span
                      className={`text-[10px] tracking-tight transition-colors ${
                        isActive ? "font-extrabold text-vendix-brand" : "font-medium text-slate-400"
                      }`}
                    >
                      {tab.label}
                    </span>
                    {isGroup && (
                      <ChevronUp
                        size={10}
                        className={`transition-transform duration-300 ${
                          isGroupOpen ? "rotate-180" : "rotate-0"
                        } ${isActive ? "text-vendix-brand" : "text-slate-400"}`}
                      />
                    )}
                  </div>
                </div>
              </>
            );

            if (isGroup) {
              if (tab.items.length === 1) {
                return (
                  <Link
                    key={tab.id}
                    to={tab.items[0].path}
                    onClick={() => setOpenDropupGroup(null)}
                    className="relative flex h-full w-full items-center justify-center rounded-full active:scale-95 transition-transform"
                  >
                    {innerContent}
                  </Link>
                );
              }
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setOpenDropupGroup((prev) => (prev === tab.id ? null : tab.id))
                  }
                  aria-expanded={isGroupOpen}
                  aria-label={`Ouvrir le menu ${tab.label}`}
                  className="relative flex h-full w-full items-center justify-center rounded-full active:scale-95 transition-transform"
                >
                  {innerContent}
                </button>
              );
            }

            return (
              <Link
                key={tab.id}
                to={tab.path}
                onClick={() => setOpenDropupGroup(null)}
                className="relative flex h-full w-full items-center justify-center rounded-full active:scale-95 transition-transform"
              >
                {innerContent}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

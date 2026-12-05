import { useState, useMemo, useEffect, useRef } from "react";
import {
  X,
  Banknote,
  Smartphone,
  CreditCard,
  Wallet,
  CheckCircle,
  AlertTriangle,
  User,
} from "lucide-react";
import { customersService } from "../../api/services.js";
import MoneyDisplay from "../ui/MoneyDisplay";

const formatPrice = (price) =>
  new Intl.NumberFormat("fr-FR").format(Number(price) || 0) + " FCFA";

export default function PaymentModal({
  isOpen,
  totalAmount = 0,
  onClose,
  onConfirm,
}) {
  const [paidAmount, setPaidAmount] = useState(String(totalAmount));
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customCustomerName, setCustomCustomerName] = useState("");
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customers, setCustomers] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (isDropdownOpen) {
          setIsDropdownOpen(false);
        } else {
          onClose?.();
        }
      }
    };
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, isDropdownOpen, onClose]);

  useEffect(() => {
    let isMounted = true;
    async function fetchCustomers() {
      try {
        const result = await customersService.getAll();
        if (isMounted && Array.isArray(result)) {
          setCustomers(result.map((c) => ({
            id: c.id,
            fullName: c.full_name,
            phone: c.phone,
            currentDebt: c.outstanding_debt || 0,
            oldestDebtDate: c.sales?.[0]?.created_at || null,
          })));
        }
      } catch (err) {
        if (isMounted) {
          setCustomers([]);
        }
      }
    }

    if (isOpen) {
      fetchCustomers();
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const selectedCustomerObj = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customers.find((c) => c.id === selectedCustomerId) || null;
  }, [customers, selectedCustomerId]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    if (!q) return customers.slice(0, 8);
    return customers.filter(
      (c) =>
        (c.fullName && c.fullName.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q))
    ).slice(0, 8);
  }, [customers, customerSearchQuery]);

  const debtAgeDays = useMemo(() => {
    if (!selectedCustomerObj || !selectedCustomerObj.oldestDebtDate) return 0;
    const debtTime = new Date(selectedCustomerObj.oldestDebtDate).getTime();
    if (isNaN(debtTime)) return 0;
    const diffMs = Date.now() - debtTime;
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  }, [selectedCustomerObj]);

  if (!isOpen) return null;

  const numericPaid = Number(paidAmount) || 0;
  const remainingAmount = Math.max(totalAmount - numericPaid, 0);
  const changeAmount = Math.max(numericPaid - totalAmount, 0);

  // La vente est valide si montant payé >= 0, mais si dette, un client doit être désigné
  const isCreditSale = remainingAmount > 0;
  const isCustomerProvided =
    selectedCustomerId !== "" || customCustomerName.trim().length > 0;
  const isValid = !isSubmitting && (!isCreditSale || isCustomerProvided);

  const paymentMethods = [
    { id: "CASH", label: "Espèces", icon: Banknote },
    { id: "MOBILE_MONEY", label: "Mobile Money", icon: Smartphone },
    { id: "CARD", label: "Carte", icon: CreditCard },
    { id: "CREDIT", label: "Crédit", icon: Wallet },
  ];

  const handleConfirm = async () => {
    if (!isValid || isSubmitting) return;

    setIsSubmitting(true);

    let customerName = "Client Comptoir";
    let customerId = null;

    if (selectedCustomerId) {
      const found = customers.find((c) => c.id === selectedCustomerId);
      if (found) {
        customerName = found.fullName;
        customerId = found.id;
      }
    } else if (customCustomerName.trim()) {
      customerName = customCustomerName.trim();
    }

    try {
      await onConfirm?.({
        paidAmount: numericPaid,
        paymentMethod,
        remainingAmount,
        changeAmount,
        customerId,
        customerName,
        status:
          numericPaid === 0
            ? "NON_PAYEE"
            : remainingAmount > 0
            ? "PARTIELLEMENT_PAYEE"
            : "PAYEE",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* En-tête */}
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Encaisser la vente</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Précisez le règlement et le client associé.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Corps */}
        <div className="space-y-5 p-5">
          {/* Montant total */}
          <div className="flex items-center justify-between rounded-xl bg-blue-50 p-4">
            <span className="text-sm font-semibold text-vendix-brand">
              Montant total net
            </span>
            <span className="text-2xl font-black text-vendix-brand">
              {formatPrice(totalAmount)}
            </span>
          </div>

          {/* Sélection du client avec autocomplétion intelligente */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <User size={15} className="text-vendix-brand" />
                <span>Client associé {isCreditSale && <span className="text-red-500">*</span>}</span>
              </label>
              {selectedCustomerObj && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId("");
                    setCustomerSearchQuery("");
                  }}
                  className="text-[11px] font-semibold text-slate-400 hover:text-red-600 underline"
                >
                  Changer
                </button>
              )}
            </div>

            {selectedCustomerObj ? (
              <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{selectedCustomerObj.fullName}</p>
                  <p className="text-xs text-slate-500">{selectedCustomerObj.phone || "Sans téléphone"}</p>
                </div>
                {selectedCustomerObj.currentDebt > 0 && (
                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    Dette : {formatPrice(selectedCustomerObj.currentDebt)}
                  </span>
                )}
              </div>
            ) : (
              <div className="relative" ref={dropdownRef}>
                <input
                  type="text"
                  placeholder="Rechercher par nom ou téléphone (ou saisir un nouveau client)..."
                  value={customerSearchQuery}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setCustomerSearchQuery(e.target.value);
                    setCustomCustomerName(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm outline-none focus:border-vendix-brand focus:ring-1 focus:ring-vendix-brand"
                />

                {isDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                    {filteredCustomers.length > 0 ? (
                      <div className="divide-y divide-slate-100">
                        {filteredCustomers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedCustomerId(c.id);
                              setCustomerSearchQuery(c.fullName);
                              setCustomCustomerName("");
                              setIsDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-between p-2.5 text-left transition hover:bg-blue-50/70"
                          >
                            <div>
                              <p className="text-xs font-bold text-slate-900">{c.fullName}</p>
                              <p className="text-[11px] text-slate-400">{c.phone}</p>
                            </div>
                            {c.currentDebt > 0 ? (
                              <span className="text-[11px] font-bold text-amber-700">
                                Dû : {formatPrice(c.currentDebt)}
                              </span>
                            ) : (
                              <span className="text-[11px] text-emerald-600 font-semibold">À jour</span>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-500">
                        Aucun client existant pour &quot;{customerSearchQuery}&quot;.
                        <p className="mt-1 font-bold text-vendix-brand">
                          Sera enregistré sous ce nom.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {isCreditSale && !isCustomerProvided && (
              <p className="flex items-center gap-1 text-xs font-semibold text-red-600">
                <AlertTriangle size={14} />
                Veuillez désigner un client pour enregistrer une vente à crédit.
              </p>
            )}

            {/* Alerte Risque d'impayé / Dette ancienne */}
            {selectedCustomerObj && selectedCustomerObj.currentDebt > 0 && (
              <div
                className={`rounded-xl p-3 text-xs border ${
                  debtAgeDays > 30
                    ? "bg-red-50 border-red-200 text-red-800"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle size={14} className={debtAgeDays > 30 ? "text-red-600" : "text-amber-600"} />
                  <span>
                    {debtAgeDays > 30
                      ? `Attention : Dette ancienne critique (${debtAgeDays} jours)`
                      : "Dette en cours"}
                  </span>
                </div>
                <p className="mt-1 leading-snug">
                  Ce client doit déjà {formatPrice(selectedCustomerObj.currentDebt)}.
                  {debtAgeDays > 30 && " Une autorisation ou un acompte est fortement recommandé avant d'octroyer un nouveau crédit."}
                </p>
              </div>
            )}
          </div>

          {/* Montant versé */}
          <div>
            <label
              htmlFor="paidAmount"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Montant versé par le client (FCFA)
            </label>
            <input
              id="paidAmount"
              type="number"
              min="0"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-xl font-money font-black outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              placeholder="0"
            />

            {/* Raccourcis de coupures usuelles FCFA */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPaidAmount(String(totalAmount));
                  if (paymentMethod === "CREDIT") {
                    setPaymentMethod("CASH");
                  }
                }}
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 btn-press"
              >
                Paiement exact
              </button>
              {[1000, 2000, 5000, 10000].map((denomination) => (
                <button
                  key={denomination}
                  type="button"
                  onClick={() => setPaidAmount(String((Number(paidAmount) || 0) + denomination))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 btn-press"
                >
                  +{denomination.toLocaleString('fr-FR')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPaidAmount("0");
                  setPaymentMethod("CREDIT");
                }}
                className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 btn-press"
              >
                Crédit (0 FCFA)
              </button>
            </div>
          </div>

          {/* Mode de paiement */}
          <div>
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Mode de paiement
            </span>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {paymentMethods.map((method) => {
                const Icon = method.icon;
                const isSelected = paymentMethod === method.id;

                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(method.id);
                      if (method.id === "CREDIT" && Number(paidAmount) === totalAmount) {
                        setPaidAmount("0");
                      }
                    }}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-bold transition ${
                      isSelected
                        ? "border-vendix-brand bg-blue-50 text-vendix-brand ring-2 ring-vendix-brand/20"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bilan financier de la transaction */}
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/60">
            {remainingAmount > 0 ? (
              <div className="flex items-center justify-between text-amber-900">
                <span className="text-xs font-bold uppercase tracking-wider">Reste à recouvrer (Dette client)</span>
                <MoneyDisplay amount={remainingAmount} size="md" className="text-amber-800 font-black" />
              </div>
            ) : changeAmount > 0 ? (
              <div className="flex items-center justify-between text-emerald-900">
                <span className="text-xs font-bold uppercase tracking-wider">Monnaie à rendre au client</span>
                <MoneyDisplay amount={changeAmount} size="xl" className="text-emerald-700 font-black" />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle size={16} />
                <span>Règlement intégral comptant</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 border-t border-slate-100 p-5 bg-slate-50/30">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-300 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 btn-press"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isValid || isSubmitting}
            className="flex-1 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white transition hover:bg-emerald-700 active:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 shadow-sm"
          >
            {isSubmitting ? "Enregistrement..." : "Valider et imprimer le reçu"}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  Plus,
  RefreshCw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { ledgerService, recurringChargesService } from '../../api/services.js';

const PERIODS = [
  { id: '7d', label: '7 jours' },
  { id: '30d', label: '30 jours' },
  { id: '90d', label: '90 jours' },
  { id: '12m', label: '12 mois' },
];

const CURVE_LAYERS = [
  { key: 'credit', label: 'Ventes (Entrées)', colorClass: 'text-emerald-500', dotClass: 'bg-emerald-500' },
  { key: 'afterPurchases', label: 'Après achats', colorClass: 'text-sky-500', dotClass: 'bg-sky-500' },
  { key: 'afterFixedCharges', label: 'Après charges fixes', colorClass: 'text-amber-500', dotClass: 'bg-amber-500' },
  { key: 'result', label: 'Bénéfice final', colorClass: 'text-vendix-brand', dotClass: 'bg-vendix-brand' },
  { key: 'debit', label: 'Total sorties', colorClass: 'text-rose-500', dotClass: 'bg-rose-500' },
];

const PERIODICITY_LABELS = {
  DAILY: 'Journalière',
  WEEKLY: 'Hebdomadaire',
  MONTHLY: 'Mensuelle',
  YEARLY: 'Annuelle',
};

const CATEGORY_OPTIONS = [
  { value: 'RENT', label: 'Loyer' },
  { value: 'ELECTRICITY', label: 'Électricité' },
  { value: 'SALARY', label: 'Salaire' },
  { value: 'INTERNET', label: 'Internet' },
  { value: 'TRANSPORT', label: 'Transport' },
  { value: 'PACKAGING', label: 'Emballage' },
  { value: 'OTHER', label: 'Autre' },
];

function formatFcfa(value) {
  const num = Number(value) || 0;
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(num))} FCFA`;
}

function formatDateShort(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  }).format(date);
}

function ResultCurveChart({ series, activeKeys, onToggleKey }) {
  const width = 640;
  const height = 220;
  const padX = 28;
  const padY = 20;

  const { paths, zeroY } = useMemo(() => {
    if (!Array.isArray(series) || series.length === 0) {
      return { paths: {}, zeroY: height - padY };
    }

    const keysToPlot = activeKeys.length > 0 ? activeKeys : ['result'];
    const values = [
      0,
      ...series.flatMap((p) => keysToPlot.map((k) => Number(p[k]) || 0)),
    ];
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values, 1);
    const range = Math.max(maxVal - minVal, 1);
    const stepX = series.length > 1 ? (width - padX * 2) / (series.length - 1) : 0;

    const toY = (v) => padY + ((maxVal - v) / range) * (height - padY * 2);
    const built = {};
    for (const key of keysToPlot) {
      built[key] = series
        .map(
          (p, idx) =>
            `${idx === 0 ? 'M' : 'L'} ${(padX + idx * stepX).toFixed(1)} ${toY(Number(p[key]) || 0).toFixed(1)}`,
        )
        .join(' ');
    }

    return { paths: built, zeroY: toY(0) };
  }, [series, activeKeys]);

  if (!series || series.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-slate-400">
        Aucune donnée sur cette période.
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {CURVE_LAYERS.map((layer) => {
          const active = activeKeys.includes(layer.key);
          return (
            <button
              key={layer.key}
              type="button"
              onClick={() => onToggleKey(layer.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'border-slate-300 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${layer.dotClass}`} />
              <span>{layer.label}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full min-w-[320px]"
          role="img"
          aria-label="Courbe d'évolution des ventes, sous-totaux après charges et bénéfice final"
        >
          <line
            x1={padX}
            y1={zeroY}
            x2={width - padX}
            y2={zeroY}
            stroke="currentColor"
            strokeDasharray="4 4"
            className="text-slate-200"
          />
          {CURVE_LAYERS.filter((l) => paths[l.key]).map((layer) => (
            <path
              key={layer.key}
              d={paths[layer.key]}
              fill="none"
              stroke="currentColor"
              strokeWidth={layer.key === 'result' ? '2.8' : '2'}
              className={layer.colorClass}
            />
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{series[0]?.date}</span>
        <span>{series[series.length - 1]?.date}</span>
      </div>
    </div>
  );
}

export default function LedgerPage() {
  const [period, setPeriod] = useState('30d');
  const [filterType, setFilterType] = useState('ALL');
  const [activeCurves, setActiveCurves] = useState([
    'credit',
    'afterPurchases',
    'afterFixedCharges',
    'result',
  ]);
  const [register, setRegister] = useState({
    summary: { totalCredit: 0, totalDebit: 0, netResult: 0 },
    waterfall: {
      totalSales: 0,
      totalPurchases: 0,
      afterPurchases: 0,
      totalFixedCharges: 0,
      afterFixedCharges: 0,
      totalOtherExpenses: 0,
      finalBalance: 0,
    },
    entries: [],
  });
  const [curve, setCurve] = useState([]);
  const [charges, setCharges] = useState([]);
  const [amountDrafts, setAmountDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const [newCharge, setNewCharge] = useState({
    name: '',
    category: 'RENT',
    periodicity: 'MONTHLY',
    defaultAmount: '',
    paymentMethod: 'CASH',
  });
  const [creating, setCreating] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [regData, curveData, chargesData] = await Promise.all([
        ledgerService.getRegister({ type: filterType, limit: 100 }),
        ledgerService.getResultCurve(period),
        recurringChargesService.getAll(),
      ]);

      setRegister(
        regData?.summary
          ? {
              summary: regData.summary,
              waterfall: regData.waterfall ?? {
                totalSales: regData.summary.totalCredit,
                totalPurchases: 0,
                afterPurchases: regData.summary.totalCredit,
                totalFixedCharges: 0,
                afterFixedCharges: regData.summary.totalCredit,
                totalOtherExpenses: regData.summary.totalDebit,
                finalBalance: regData.summary.netResult,
              },
              entries: Array.isArray(regData.entries) ? regData.entries : [],
            }
          : {
              summary: { totalCredit: 0, totalDebit: 0, netResult: 0 },
              waterfall: {
                totalSales: 0,
                totalPurchases: 0,
                afterPurchases: 0,
                totalFixedCharges: 0,
                afterFixedCharges: 0,
                totalOtherExpenses: 0,
                finalBalance: 0,
              },
              entries: [],
            },
      );
      setCurve(Array.isArray(curveData?.series) ? curveData.series : []);
      const list = Array.isArray(chargesData) ? chargesData : [];
      setCharges(list);
      setAmountDrafts(
        Object.fromEntries(list.map((c) => [c.id, String(c.default_amount ?? '')])),
      );
    } catch (err) {
      setError(err?.message || 'Impossible de charger le suivi financier.');
    } finally {
      setLoading(false);
    }
  }, [filterType, period]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleCurveKey = (key) => {
    setActiveCurves((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const handleCreateCharge = async (event) => {
    event.preventDefault();
    const amount = Number.parseInt(newCharge.defaultAmount, 10);
    if (!newCharge.name.trim() || !Number.isFinite(amount) || amount <= 0) return;

    try {
      setCreating(true);
      await recurringChargesService.create({
        name: newCharge.name.trim(),
        category: newCharge.category,
        periodicity: newCharge.periodicity,
        defaultAmount: amount,
        paymentMethod: newCharge.paymentMethod,
      });
      setNewCharge({
        name: '',
        category: 'RENT',
        periodicity: 'MONTHLY',
        defaultAmount: '',
        paymentMethod: 'CASH',
      });
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Impossible de créer la charge périodique.');
    } finally {
      setCreating(false);
    }
  };

  const handleRecordCharge = async (charge) => {
    const parsed = Number.parseInt(amountDrafts[charge.id] ?? charge.default_amount, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    try {
      setBusyId(charge.id);
      await recurringChargesService.record(charge.id, parsed);
      await loadAll();
    } catch (err) {
      setError(err?.message || "Impossible d'enregistrer cette charge.");
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteCharge = async (id) => {
    try {
      setBusyId(id);
      await recurringChargesService.remove(id);
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Impossible de supprimer la charge.');
    } finally {
      setBusyId('');
    }
  };

  const wf = register.waterfall;

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3.5 py-4 pb-24 sm:px-6 md:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Suivi financier &amp; Charges
          </h1>
          <p className="text-xs text-slate-500">
            Suivez vos entrées, vos sorties, vos sous-totaux après chaque type de charge et votre bénéfice final.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Actualiser</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* 3 KPIs simples */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Argent rentré (Ventes)</span>
            <ArrowDownLeft size={15} className="text-emerald-600" />
          </div>
          <p className="mt-2 text-lg font-black text-emerald-700">
            {formatFcfa(register.summary.totalCredit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Argent sorti (Charges &amp; Achats)</span>
            <ArrowUpRight size={15} className="text-rose-600" />
          </div>
          <p className="mt-2 text-lg font-black text-rose-700">
            {formatFcfa(register.summary.totalDebit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Ce qu&apos;il vous reste (Bénéfice)</span>
            <TrendingUp size={15} className="text-vendix-brand" />
          </div>
          <p
            className={`mt-2 text-lg font-black ${
              register.summary.netResult >= 0 ? 'text-vendix-brand' : 'text-rose-700'
            }`}
          >
            {formatFcfa(register.summary.netResult)}
          </p>
        </div>
      </div>

      {/* Sous-totaux par étape (Cascade claire) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5">
        <h2 className="mb-3 text-sm font-bold text-slate-900">
          Où passe votre argent ? (Sous-totaux par palier)
        </h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              1. Ventes encaissées
            </p>
            <p className="mt-1 text-base font-black text-emerald-800">
              {formatFcfa(wf.totalSales)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Total des entrées</p>
          </div>

          <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
              2. Après achats stock
            </p>
            <p className="mt-1 text-base font-black text-sky-900">
              {formatFcfa(wf.afterPurchases)}
            </p>
            <p className="mt-1 text-[11px] text-rose-600">
              - {formatFcfa(wf.totalPurchases)} d&apos;achats
            </p>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
              3. Après charges fixes
            </p>
            <p className="mt-1 text-base font-black text-amber-900">
              {formatFcfa(wf.afterFixedCharges)}
            </p>
            <p className="mt-1 text-[11px] text-rose-600">
              - {formatFcfa(wf.totalFixedCharges)} de charges fixes
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              4. Bénéfice final
            </p>
            <p
              className={`mt-1 text-base font-black ${
                wf.finalBalance >= 0 ? 'text-vendix-brand' : 'text-rose-700'
              }`}
            >
              {formatFcfa(wf.finalBalance)}
            </p>
            <p className="mt-1 text-[11px] text-rose-600">
              - {formatFcfa(wf.totalOtherExpenses)} autres dépenses
            </p>
          </div>
        </div>
      </section>

      {/* Courbe interactive des sous-totaux */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Évolution de vos totaux dans le temps
            </h2>
            <p className="text-[11px] text-slate-500">
              Cliquez sur un palier ci-dessous pour afficher ou masquer sa courbe.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  period === p.id
                    ? 'bg-white text-vendix-brand shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {loading && curve.length === 0 ? (
          <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <ResultCurveChart
            series={curve}
            activeKeys={activeCurves}
            onToggleKey={toggleCurveKey}
          />
        )}
      </section>

      {/* Configuration des charges périodiques */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarClock size={17} className="text-vendix-brand" />
          <h2 className="text-sm font-bold text-slate-900">
            Mes charges fixes (périodiques)
          </h2>
        </div>

        <form
          onSubmit={handleCreateCharge}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            maxLength={100}
            value={newCharge.name}
            onChange={(e) => setNewCharge((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Ex : Loyer, Électricité, Internet..."
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-vendix-brand sm:col-span-4"
          />
          <select
            value={newCharge.category}
            onChange={(e) => setNewCharge((prev) => ({ ...prev, category: e.target.value }))}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-vendix-brand sm:col-span-2"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={newCharge.periodicity}
            onChange={(e) => setNewCharge((prev) => ({ ...prev, periodicity: e.target.value }))}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-vendix-brand sm:col-span-2"
          >
            {Object.entries(PERIODICITY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            required
            value={newCharge.defaultAmount}
            onChange={(e) =>
              setNewCharge((prev) => ({ ...prev, defaultAmount: e.target.value }))
            }
            placeholder="Montant FCFA"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-vendix-brand sm:col-span-2"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-vendix-brand px-3 py-2 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50 sm:col-span-2"
          >
            <Plus size={14} />
            <span>Ajouter</span>
          </button>
        </form>

        {charges.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Aucune charge fixe configurée. Ajoutez vos charges régulières pour n&apos;avoir qu&apos;à ajuster le montant à chaque échéance.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {charges.map((charge) => (
              <div
                key={charge.id}
                className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{charge.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {PERIODICITY_LABELS[charge.periodicity] || charge.periodicity} • Prochaine échéance :{' '}
                    {formatDateShort(charge.next_due_date)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    aria-label={`Montant pour ${charge.name}`}
                    value={amountDrafts[charge.id] ?? ''}
                    onChange={(e) =>
                      setAmountDrafts((prev) => ({
                        ...prev,
                        [charge.id]: e.target.value,
                      }))
                    }
                    className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-900 outline-none focus:border-vendix-brand sm:h-9 sm:w-28 sm:flex-none"
                  />
                  <button
                    type="button"
                    disabled={busyId === charge.id}
                    onClick={() => void handleRecordCharge(charge)}
                    className="inline-flex h-10 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50 sm:h-9"
                  >
                    <Check size={13} />
                    <span>Enregistrer</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === charge.id}
                    onClick={() => void handleDeleteCharge(charge.id)}
                    aria-label={`Supprimer ${charge.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 sm:h-9 sm:w-9"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Historique Entrées / Sorties */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Historique des entrées et sorties
          </h2>
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { id: 'ALL', label: 'Tout' },
              { id: 'CREDIT', label: 'Entrées (Ventes)' },
              { id: 'DEBIT', label: 'Sorties (Charges)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  filterType === tab.id
                    ? 'bg-white text-vendix-brand shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading && register.entries.length === 0 ? (
          <div className="space-y-2">
            <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : register.entries.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            Aucune opération enregistrée pour le moment.
          </p>
        ) : (
          <>
            {/* Vue cartes mobile */}
            <div className="space-y-2.5 md:hidden">
              {register.entries.map((entry) => {
                const isCredit = entry.credit > 0;
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {entry.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateShort(entry.date)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-1 text-xs font-black ${
                          isCredit
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {isCredit
                          ? `+ ${formatFcfa(entry.credit)}`
                          : `- ${formatFcfa(entry.debit)}`}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-200/70 pt-1.5 text-[11px] text-slate-500">
                      <span>Reste cumulé</span>
                      <span className="font-bold text-slate-800">
                        {formatFcfa(entry.runningBalance)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vue tableau ordinateur */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-3">Date</th>
                    <th className="py-2.5 pr-3">Opération</th>
                    <th className="py-2.5 pr-3 text-right">Sorties (-)</th>
                    <th className="py-2.5 pr-3 text-right">Entrées (+)</th>
                    <th className="py-2.5 text-right">Reste cumulé</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {register.entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                        {formatDateShort(entry.date)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {entry.label}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-rose-600">
                        {entry.debit > 0 ? `- ${formatFcfa(entry.debit)}` : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-emerald-600">
                        {entry.credit > 0 ? `+ ${formatFcfa(entry.credit)}` : '—'}
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-800">
                        {formatFcfa(entry.runningBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

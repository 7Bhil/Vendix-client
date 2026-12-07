import { useEffect, useState } from 'react';
import { TrendingUp, Eye, Package } from 'lucide-react';
import { commerceService } from '../../api/services.js';

export default function TrafficOverviewCard() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState({ totalViews: 0, series: [], topProducts: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    commerceService
      .getTraffic(days)
      .then((res) => {
        if (active && res) {
          setData({
            totalViews: Number(res.totalViews ?? 0),
            series: Array.isArray(res.series) ? res.series : [],
            topProducts: Array.isArray(res.topProducts) ? res.topProducts : [],
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  const maxDayViews = Math.max(1, ...data.series.map((p) => p.views));
  const maxProductViews = Math.max(1, ...data.topProducts.map((p) => p.viewsCount));
  const periodViews = data.series.reduce((sum, p) => sum + p.views, 0);

  return (
    <div className="space-y-4">
      {/* Courbe journalière de la boutique */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-vendix-brand" />
              <h2 className="text-sm font-bold text-slate-900">Trafic de ma boutique</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {periodViews.toLocaleString('fr-FR')} visite(s) sur {days} jours · Total :{' '}
              {data.totalViews.toLocaleString('fr-FR')}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  days === d
                    ? 'bg-vendix-brand text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {d}j
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          {loading && data.series.length === 0 ? (
            <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
          ) : data.series.length === 0 ? (
            <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
              Aucune visite enregistrée sur cette période.
            </div>
          ) : (
            <div className="flex h-32 items-end gap-1 pt-3">
              {data.series.map((point) => {
                const heightPct = Math.max(5, Math.round((point.views / maxDayViews) * 100));
                const shortDate = point.date.slice(5).split('-').reverse().join('/');
                return (
                  <div
                    key={point.date}
                    className="group flex flex-1 flex-col items-center justify-end h-full"
                    title={`${shortDate} : ${point.views} visite(s)`}
                  >
                    <div
                      className="w-full max-w-[22px] rounded-t-md bg-vendix-brand/80 transition-all group-hover:bg-vendix-brand"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Barres horizontales : produits les plus consultés */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Eye size={16} className="text-vendix-brand" />
          <h2 className="text-sm font-bold text-slate-900">
            Produits les plus consultés
          </h2>
        </div>

        {data.topProducts.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            Partagez vos articles pour suivre ici quels produits attirent le plus de clients.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {data.topProducts.map((item) => {
              const widthPct = Math.max(
                4,
                Math.round((item.viewsCount / maxProductViews) * 100),
              );
              return (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-6 w-6 shrink-0 rounded-md object-cover border border-slate-200"
                        />
                      ) : (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400">
                          <Package size={12} />
                        </span>
                      )}
                      <span className="truncate font-semibold text-slate-800">
                        {item.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-700">
                      {item.viewsCount.toLocaleString('fr-FR')} vue{item.viewsCount > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-vendix-brand transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

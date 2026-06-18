import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { dataPage } from '../data/content';

/* Couleurs de marque réutilisées dans les graphiques. */
const FOREST = '#2d5f3f';
const GOLD = '#c9a227';

/* Formes exploitées par les graphiques et la table. */
type PricePoint = { date: string; price: number };
type ProductionPoint = { country: string; tonnes: number };

/* --------------------------------------------------------------------------
 * Données de démonstration (mock) — valeurs illustratives, non officielles.
 * Servent de repli automatique quand l'API n'est pas configurée / indisponible.
 * ------------------------------------------------------------------------ */
const MOCK_PRICES: PricePoint[] = [
  { date: '2025-01', price: 7.1 },
  { date: '2025-02', price: 7.4 },
  { date: '2025-03', price: 6.9 },
  { date: '2025-04', price: 7.8 },
  { date: '2025-05', price: 8.3 },
  { date: '2025-06', price: 8.0 },
  { date: '2025-07', price: 7.6 },
  { date: '2025-08', price: 8.1 },
  { date: '2025-09', price: 8.7 },
  { date: '2025-10', price: 9.2 },
  { date: '2025-11', price: 8.9 },
  { date: '2025-12', price: 9.5 },
];

// Production annuelle indicative (milliers de tonnes) — non fournie par l'API à ce jour.
const MOCK_PRODUCTION: ProductionPoint[] = [
  { country: 'Côte d’Ivoire', tonnes: 2200 },
  { country: 'Ghana', tonnes: 750 },
  { country: 'Indonésie', tonnes: 660 },
  { country: 'Équateur', tonnes: 430 },
  { country: 'Cameroun', tonnes: 290 },
];

/* --------------------------------------------------------------------------
 * Mapping API → formes graphiques — SEUL endroit où l'on touche la réponse brute.
 * Modifier ici les noms de champs une fois la vraie réponse connue.
 * ------------------------------------------------------------------------ */
function mapPriceSeries(rows: unknown[]): PricePoint[] {
  return rows
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((row: any) => {
      const date = row.date ?? row.period ?? row.month ?? row.timestamp;
      const price = Number(row.price ?? row.value ?? row.usd ?? row.amount);
      return { date: String(date ?? ''), price };
    })
    .filter((p) => p.date !== '' && Number.isFinite(p.price));
}

/** Extrait le tableau de lignes d'une réponse `{ items: [...] }` ou `[...]`. */
function extractRows(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown[] }).items)) {
    return (payload as { items: unknown[] }).items;
  }
  return [];
}

type Source = 'live' | 'demo';

const API_URL = import.meta.env.VITE_DATA_API_URL as string | undefined;
const API_TOKEN = import.meta.env.VITE_DATA_API_TOKEN as string | undefined;

export function DataPage() {
  const [prices, setPrices] = useState<PricePoint[]>(MOCK_PRICES);
  const [production] = useState<ProductionPoint[]>(MOCK_PRODUCTION);
  const [source, setSource] = useState<Source>('demo');
  // Sans URL configurée, on ne charge rien : on démarre directement sur le mock.
  const [loading, setLoading] = useState(Boolean(API_URL));

  useEffect(() => {
    // Pas d'URL → on reste sur le mock (zéro config requise).
    if (!API_URL) return;

    let cancelled = false;

    (async () => {
      try {
        const headers: Record<string, string> = {
          // En-têtes requis par le partenaire courant (Mahoufarm).
          'x-profile-type': 'coop',
          'x-profile-id': '26',
        };
        if (API_TOKEN) headers.Authorization = `bearer ${API_TOKEN}`;

        const res = await fetch(API_URL, { headers });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const rows = extractRows(await res.json());
        const mapped = mapPriceSeries(rows);

        if (cancelled) return;
        if (mapped.length === 0) throw new Error('Réponse vide');

        setPrices(mapped);
        setSource('live');
      } catch {
        // Repli silencieux sur les données de démonstration.
        if (!cancelled) setSource('demo');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const avgPrice = useMemo(() => {
    if (prices.length === 0) return 0;
    return prices.reduce((sum, p) => sum + p.price, 0) / prices.length;
  }, [prices]);

  const topProducer = useMemo(() => {
    return production.reduce(
      (top, p) => (p.tonnes > top.tonnes ? p : top),
      production[0],
    );
  }, [production]);

  const isLive = source === 'live';

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-ivory-100 text-cacao-800 pt-24 md:pt-28 pb-20 md:pb-28">
        <div className="container-page">
          {/* En-tête */}
          <header className="max-w-3xl">
            <p className="eyebrow mb-4">{dataPage.eyebrow}</p>
            <h1
              className="font-display text-cacao-900"
              style={{ fontSize: 'var(--text-h2)' }}
            >
              {dataPage.title}
            </h1>
            <p className="mt-5 text-cacao-700 leading-relaxed max-w-[65ch]">
              {dataPage.intro}
            </p>
            <div className="mt-6">
              <StatusBadge live={isLive} loading={loading} />
            </div>
          </header>

          {/* KPI */}
          <section className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <KpiCard label={dataPage.kpis.avgPrice}>
              <span className="font-display text-4xl text-cacao-900">
                {avgPrice.toFixed(2)}
              </span>
              <span className="ml-2 text-sm text-cacao-700">
                {dataPage.kpis.avgPriceUnit}
              </span>
            </KpiCard>
            <KpiCard label={dataPage.kpis.topProducer}>
              <span className="font-display text-3xl text-cacao-900">
                {topProducer?.country}
              </span>
            </KpiCard>
            <KpiCard label={dataPage.kpis.points}>
              <span className="font-display text-4xl text-cacao-900">
                {prices.length}
              </span>
            </KpiCard>
          </section>

          {/* Graphiques */}
          <section className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard
              title={dataPage.charts.priceTitle}
              subtitle={dataPage.charts.priceSubtitle}
            >
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={prices} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
                  <CartesianGrid stroke="#2a181012" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#4f3322' }}
                    tickLine={false}
                    axisLine={{ stroke: '#2a181020' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#4f3322' }}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: GOLD, strokeWidth: 1 }} />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke={FOREST}
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: FOREST }}
                    activeDot={{ r: 5, fill: GOLD }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title={dataPage.charts.productionTitle}
              subtitle={dataPage.charts.productionSubtitle}
            >
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={production} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
                  <CartesianGrid stroke="#2a181012" vertical={false} />
                  <XAxis
                    dataKey="country"
                    tick={{ fontSize: 11, fill: '#4f3322' }}
                    tickLine={false}
                    axisLine={{ stroke: '#2a181020' }}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#4f3322' }}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#2a18100a' }} />
                  <Bar dataKey="tonnes" fill={FOREST} radius={[3, 3, 0, 0]} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </section>

          {/* Table des lignes brutes */}
          <section className="mt-6">
            <ChartCard title={dataPage.table.title} subtitle={dataPage.table.subtitle}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-cacao-900/10">
                      <th className="py-3 pr-4 font-medium text-cacao-700">
                        {dataPage.table.headers.date}
                      </th>
                      <th className="py-3 pr-4 font-medium text-cacao-700 text-right">
                        {dataPage.table.headers.price}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {prices.map((row) => (
                      <tr
                        key={row.date}
                        className="border-b border-cacao-900/5 last:border-0"
                      >
                        <td className="py-2.5 pr-4 text-cacao-800">{row.date}</td>
                        <td className="py-2.5 pr-4 text-cacao-800 text-right tabular-nums">
                          {row.price.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

/* --------------------------------- UI --------------------------------- */

const TOOLTIP_STYLE = {
  background: '#faf7f0',
  border: '1px solid rgba(42,24,16,0.12)',
  borderRadius: 4,
  fontSize: 12,
  color: '#3b2417',
} as const;

function StatusBadge({ live, loading }: { live: boolean; loading: boolean }) {
  if (loading) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-cacao-900/15 bg-white px-3 py-1.5 text-xs font-medium text-cacao-700">
        <span className="h-2 w-2 rounded-full bg-cacao-700/40 animate-pulse" aria-hidden />
        Chargement…
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
        live
          ? 'border-forest-600/30 bg-forest-600/10 text-forest-700'
          : 'border-gold-600/30 bg-gold-500/10 text-gold-600'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${live ? 'bg-forest-600' : 'bg-gold-500'}`}
        aria-hidden
      />
      {live ? dataPage.badge.live : dataPage.badge.demo}
    </span>
  );
}

function KpiCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-white border border-cacao-900/10 rounded-sm p-6">
      <p className="eyebrow !text-cacao-700/70 text-[10px] mb-3">{label}</p>
      <p className="flex items-baseline">{children}</p>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-white border border-cacao-900/10 rounded-sm p-6">
      <h2 className="font-display text-xl text-cacao-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-cacao-700">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

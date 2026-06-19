import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle,
  Loader2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import {
  fetchPlatformAnalytics,
  type PlatformAnalyticsData,
} from '@/lib/adminApi';

const SimpleLineChart: React.FC<{
  data: { day: string; active: number }[];
  keys: string[];
  colors?: string[];
}> = ({ data, keys, colors = ['#C3ACFF'] }) => {
  const w = 600;
  const h = 200;
  const pad = 30;
  const max = Math.max(...data.flatMap((d) => keys.map((k) => d[k as keyof typeof d] as number)), 1);
  const stepX = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;
  const toY = (v: number) => h - pad - (v / max) * (h - pad * 2);

  const labelEvery = Math.max(1, Math.ceil(data.length / 8));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48">
      {keys.map((key, ki) => {
        const pts = data
          .map((d, i) => `${pad + i * stepX},${toY(d[key as keyof typeof d] as number)}`)
          .join(' ');
        return (
          <polyline
            key={key}
            points={pts}
            fill="none"
            stroke={colors[ki]}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        );
      })}
      {data.map((d, i) =>
        i % labelEvery === 0 || i === data.length - 1 ? (
          <text
            key={i}
            x={pad + i * stepX}
            y={h - 8}
            textAnchor="middle"
            className="text-[10px] fill-neutral-400"
          >
            {d.day}
          </text>
        ) : null,
      )}
    </svg>
  );
};

function formatChange(value: number): string {
  const prefix = value >= 0 ? '+' : '';
  return `${prefix}${value}%`;
}

export const PlatformAnalyticsSection: React.FC = () => {
  const [data, setData] = useState<PlatformAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPlatformAnalytics();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-neutral-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        Loading analytics...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error || 'Failed to load analytics'}
      </div>
    );
  }

  const { kpis, daily_active_users, conversion_funnel, feature_usage } = data;

  const kpiCards = [
    {
      label: 'DAU',
      value: String(kpis.dau),
      change: formatChange(kpis.dau_change_pct),
      positive: kpis.dau_change_pct >= 0,
      icon: Activity,
    },
    {
      label: 'MAU',
      value: String(kpis.mau),
      change: formatChange(kpis.mau_change_pct),
      positive: kpis.mau_change_pct >= 0,
      icon: Users,
    },
    {
      label: 'Sign-up → Paid',
      value: `${kpis.signup_to_paid_pct}%`,
      change: formatChange(kpis.signup_to_paid_change_pct),
      positive: kpis.signup_to_paid_change_pct >= 0,
      icon: TrendingUp,
    },
    {
      label: 'Retention (30d)',
      value: `${kpis.retention_30d_pct}%`,
      change: formatChange(kpis.retention_30d_change_pct),
      positive: kpis.retention_30d_change_pct >= 0,
      icon: CheckCircle,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpiCards.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
            <p className={cn('text-[10px]', s.positive ? 'text-green-600' : 'text-red-600')}>
              {s.change}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Daily Active Users (30 days)</h3>
          <SimpleLineChart data={daily_active_users} keys={['active']} colors={['#C3ACFF']} />
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Sign-up to Paid Conversion Funnel</h3>
          <div className="space-y-3 pt-4">
            {conversion_funnel.map((f) => (
              <div key={f.stage}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-600">{f.stage}</span>
                  <span className="text-neutral-900 font-medium">
                    {f.count.toLocaleString()} ({f.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-lavender-400 rounded-full"
                    style={{ width: `${Math.min(100, f.pct * 3)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Feature Usage (Last 30 Days)</h3>
        {feature_usage.length === 0 ? (
          <p className="text-sm text-neutral-400">No feature usage recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {feature_usage.map((f) => (
              <div key={f.key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-600">{f.name}</span>
                  <span className="text-neutral-500">{f.usage.toLocaleString()} uses</span>
                </div>
                <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-400 rounded-full"
                    style={{ width: `${(f.usage / f.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

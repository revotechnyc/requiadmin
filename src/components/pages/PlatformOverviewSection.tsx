import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  HardDrive,
  Loader2,
  Server,
  TrendingUp,
  UserMinus,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import {
  fetchPlatformOverview,
  type PlatformOverviewData,
} from '@/lib/adminApi';

interface MetricCardProps {
  title: string;
  value: string;
  change: number;
  icon: React.ElementType;
  prefix?: string;
  suffix?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  icon: Icon,
  prefix = '',
  suffix = '',
}) => (
  <Card className="p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-bold text-neutral-900 mt-1">
          {prefix}
          {value}
          {suffix}
        </p>
        <div className="flex items-center gap-1 mt-1.5">
          {change >= 0 ? (
            <ArrowUpRight className="w-3.5 h-3.5 text-green-500" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />
          )}
          <span className={cn('text-xs font-medium', change >= 0 ? 'text-green-600' : 'text-red-600')}>
            {Math.abs(change)}%
          </span>
          <span className="text-[10px] text-neutral-400">vs last month</span>
        </div>
      </div>
      <div className="w-10 h-10 rounded-xl bg-lavender-50 flex items-center justify-center">
        <Icon className="w-5 h-5 text-lavender-600" />
      </div>
    </div>
  </Card>
);

const SimpleBarChart: React.FC<{
  data: { month: string; mrr: number }[];
  xKey: string;
  yKey: string;
  color?: string;
}> = ({ data, xKey, yKey, color = '#C3ACFF' }) => {
  const max = Math.max(...data.map((d) => d[yKey as keyof typeof d] as number), 1);
  const w = 600;
  const h = 200;
  const pad = 30;
  const barW = data.length ? (w - pad * 2) / data.length - 4 : 0;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48">
      {data.map((d, i) => {
        const value = d[yKey as keyof typeof d] as number;
        const bh = (value / max) * (h - pad * 2);
        return (
          <rect
            key={i}
            x={pad + i * (barW + 4)}
            y={h - pad - bh}
            width={barW}
            height={bh}
            rx={3}
            fill={color}
            opacity={0.8}
          />
        );
      })}
      {data.map((d, i) => (
        <text
          key={`l${i}`}
          x={pad + i * (barW + 4) + barW / 2}
          y={h - 8}
          textAnchor="middle"
          className="text-[10px] fill-neutral-400"
        >
          {d[xKey as keyof typeof d] as string}
        </text>
      ))}
    </svg>
  );
};

const SimpleLineChart: React.FC<{
  data: { month: string; active: number; new: number; churned: number }[];
  keys: string[];
  colors?: string[];
}> = ({ data, keys, colors = ['#C3ACFF', '#8B5CF6', '#EC4899'] }) => {
  const w = 600;
  const h = 200;
  const pad = 30;
  const max = Math.max(...data.flatMap((d) => keys.map((k) => d[k as keyof typeof d] as number)), 1);
  const stepX = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;
  const toY = (v: number) => h - pad - (v / max) * (h - pad * 2);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48">
      {keys.map((key, ki) => {
        const pts = data.map((d, i) => `${pad + i * stepX},${toY(d[key as keyof typeof d] as number)}`).join(' ');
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
      {data.map((d, i) => (
        <text
          key={i}
          x={pad + i * stepX}
          y={h - 8}
          textAnchor="middle"
          className="text-[10px] fill-neutral-400"
        >
          {d.month}
        </text>
      ))}
    </svg>
  );
};

const HEALTH_ICONS: Record<string, React.ElementType> = {
  'API Latency': Zap,
  Database: HardDrive,
  'Redis / Queue': Server,
  Uptime: Wifi,
};

function formatCurrency(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export const PlatformOverviewSection: React.FC = () => {
  const [data, setData] = useState<PlatformOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPlatformOverview();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load overview');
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
        Loading overview...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error || 'Failed to load overview'}
      </div>
    );
  }

  const { kpis, revenue_trend, user_growth, system_health, recent_activity } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="MRR"
          value={formatCurrency(kpis.mrr)}
          change={kpis.mrr_change_pct}
          icon={DollarSign}
          prefix="$"
        />
        <MetricCard
          title="ARR"
          value={formatCurrency(kpis.arr)}
          change={kpis.arr_change_pct}
          icon={TrendingUp}
          prefix="$"
        />
        <MetricCard
          title="Active Users"
          value={String(kpis.active_users)}
          change={kpis.active_users_change_pct}
          icon={Users}
        />
        <MetricCard
          title="Churn Rate"
          value={String(kpis.churn_rate_pct)}
          change={kpis.churn_rate_change_pct}
          icon={UserMinus}
          suffix="%"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Revenue Trend (MRR)</h3>
          <SimpleBarChart data={revenue_trend} xKey="month" yKey="mrr" />
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">User Growth</h3>
          <SimpleLineChart
            data={user_growth}
            keys={['active', 'new', 'churned']}
            colors={['#C3ACFF', '#10B981', '#EF4444']}
          />
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">System Health</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {system_health.map((s) => {
            const Icon = HEALTH_ICONS[s.label] || Server;
            return (
              <div key={s.label} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="w-4 h-4 text-neutral-400" />
                  <span className="text-[11px] text-neutral-500">{s.label}</span>
                </div>
                <p className="text-lg font-semibold text-neutral-900">{s.value}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Recent Activity</h3>
        {recent_activity.length === 0 ? (
          <p className="text-sm text-neutral-400">No recent activity.</p>
        ) : (
          <div className="space-y-3">
            {recent_activity.map((log) => (
              <div
                key={log.id}
                className="flex items-center gap-3 py-2 border-b border-neutral-50 last:border-0"
              >
                <div
                  className={cn(
                    'w-2 h-2 rounded-full flex-shrink-0',
                    log.severity === 'critical'
                      ? 'bg-red-500'
                      : log.severity === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-green-500',
                  )}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-neutral-700">{log.action}</p>
                  <p className="text-[11px] text-neutral-400 truncate">{log.target}</p>
                </div>
                <span className="text-[10px] text-neutral-400 flex-shrink-0">
                  {log.timestamp || '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

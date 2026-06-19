import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  CreditCard,
  DollarSign,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import {
  fetchPlatformBilling,
  type PlatformBillingData,
} from '@/lib/adminApi';

const PLAN_BADGE: Record<string, string> = {
  Enterprise: 'bg-amber-50 text-amber-700',
  Pro: 'bg-blue-50 text-blue-700',
  Standard: 'bg-neutral-100 text-neutral-600',
};

function formatCurrency(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export const PlatformBillingSection: React.FC = () => {
  const [data, setData] = useState<PlatformBillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPlatformBilling();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load billing');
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
        Loading billing...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error || 'Failed to load billing'}
      </div>
    );
  }

  const { summary, subscriptions, invoices } = data;

  const summaryCards = [
    {
      label: 'Total MRR',
      value: `$${formatCurrency(summary.total_mrr)}`,
      change: null as string | null,
      icon: DollarSign,
    },
    {
      label: 'Paid Subs',
      value: String(summary.paid_subscriptions),
      change: null,
      icon: CreditCard,
    },
    {
      label: 'Trials',
      value: String(summary.trial_subscriptions),
      change: null,
      icon: Clock,
    },
    {
      label: 'Past Due',
      value: String(summary.past_due_subscriptions),
      change: summary.past_due_org,
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {summaryCards.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2">
              <s.icon className="w-4 h-4 text-neutral-400" />
              <span className="text-xs text-neutral-500">{s.label}</span>
            </div>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
            {s.change && <p className="text-[10px] text-neutral-400">{s.change}</p>}
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900">Subscriptions</h3>
          <span className="text-[11px] text-neutral-400">{subscriptions.length} total</span>
        </div>
        {subscriptions.length === 0 ? (
          <div className="py-16 text-center text-sm text-neutral-400">No subscriptions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b border-neutral-100">
                  {['ID', 'Organization', 'Plan', 'Seats', 'Amount', 'Status', 'Renewal', 'Payment'].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr
                    key={sub.id}
                    className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50"
                  >
                    <td className="py-2.5 px-4 text-[11px] text-neutral-400">{sub.id}</td>
                    <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">{sub.org}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          PLAN_BADGE[sub.plan] || 'bg-neutral-100 text-neutral-600',
                        )}
                      >
                        {sub.plan}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-neutral-600">{sub.seats}</td>
                    <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">
                      ${formatCurrency(sub.amount)}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          sub.status === 'active'
                            ? 'bg-green-50 text-green-700'
                            : sub.status === 'trial'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-red-50 text-red-700',
                        )}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-neutral-500">{sub.renew_date || '—'}</td>
                    <td className="py-2.5 px-4 text-[11px] text-neutral-400">{sub.payment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900">Recent Invoices</h3>
        </div>
        {invoices.length === 0 ? (
          <div className="py-16 text-center text-sm text-neutral-400">No invoices found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead>
                <tr className="border-b border-neutral-100">
                  {['Invoice', 'Organization', 'Amount', 'Date', 'Status', 'Method'].map((h) => (
                    <th
                      key={h}
                      className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50"
                  >
                    <td className="py-2.5 px-4 text-[11px] text-neutral-400">{inv.id}</td>
                    <td className="py-2.5 px-4 text-xs text-neutral-700">{inv.org}</td>
                    <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">
                      ${formatCurrency(inv.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-neutral-500">{inv.date || '—'}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          inv.status === 'paid'
                            ? 'bg-green-50 text-green-700'
                            : inv.status === 'failed'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-blue-50 text-blue-700',
                        )}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[11px] text-neutral-400">{inv.method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

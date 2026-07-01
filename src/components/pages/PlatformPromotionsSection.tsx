import React, { useCallback, useEffect, useState } from 'react';
import {
  Loader2, Plus, Tag, Trash2, X, AlertCircle, CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import {
  createPlatformPromotion,
  deactivatePlatformPromotion,
  fetchPlatformPromotions,
  type PlatformPromotion,
} from '@/lib/adminApi';

const PLAN_OPTIONS = [
  { id: 'standard', label: 'Standard' },
  { id: 'pro', label: 'Pro' },
  { id: 'enterprise', label: 'Enterprise' },
] as const;

export const PlatformPromotionsSection: React.FC = () => {
  const [promotions, setPromotions] = useState<PlatformPromotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    code: '',
    discount_type: 'percent' as 'percent' | 'amount',
    discount_value: '20',
    duration: 'once' as 'once' | 'repeating' | 'forever',
    duration_in_months: '3',
    max_redemptions: '',
    expires_at: '',
    restrict_plans: false,
    plan_types: [] as string[],
  });

  const loadPromotions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPlatformPromotions();
      setPromotions(data.promotions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load promotions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPromotions();
  }, [loadPromotions]);

  const resetForm = () => {
    setForm({
      code: '',
      discount_type: 'percent',
      discount_value: '20',
      duration: 'once',
      duration_in_months: '3',
      max_redemptions: '',
      expires_at: '',
      restrict_plans: false,
      plan_types: [],
    });
  };

  const togglePlan = (planId: string) => {
    setForm(prev => ({
      ...prev,
      plan_types: prev.plan_types.includes(planId)
        ? prev.plan_types.filter(p => p !== planId)
        : [...prev.plan_types, planId],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const discountValue = Number(form.discount_value);
      if (!Number.isFinite(discountValue) || discountValue <= 0) {
        throw new Error('Enter a valid discount value');
      }
      const payload: Parameters<typeof createPlatformPromotion>[0] = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: discountValue,
        duration: form.duration,
      };
      if (form.duration === 'repeating') {
        payload.duration_in_months = Number(form.duration_in_months) || 1;
      }
      if (form.max_redemptions.trim()) {
        payload.max_redemptions = Number(form.max_redemptions);
      }
      if (form.expires_at) {
        payload.expires_at = new Date(`${form.expires_at}T23:59:59Z`).toISOString();
      }
      if (form.restrict_plans && form.plan_types.length > 0) {
        payload.plan_types = form.plan_types;
      }
      const result = await createPlatformPromotion(payload);
      setSuccess(result.message || `Created promo code ${result.promotion.code}`);
      setCreateOpen(false);
      resetForm();
      await loadPromotions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create promotion');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (promotion: PlatformPromotion) => {
    if (!promotion.active) return;
    if (!window.confirm(`Deactivate promo code "${promotion.code}"? It can no longer be used at signup.`)) {
      return;
    }
    setDeactivatingId(promotion.id);
    setError(null);
    setSuccess(null);
    try {
      const result = await deactivatePlatformPromotion(promotion.id);
      setSuccess(result.message || 'Promotion deactivated');
      await loadPromotions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not deactivate promotion');
    } finally {
      setDeactivatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">Promotions</h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            Create Stripe promotion codes for customer signup. Codes are stored in Stripe and can be used at checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreateOpen(true);
            setError(null);
            setSuccess(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800"
        >
          <Plus className="w-4 h-4" />
          New promo code
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-green-50 border border-green-100 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          {success}
        </div>
      )}

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-neutral-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading promotion codes…
          </div>
        ) : promotions.length === 0 ? (
          <div className="py-16 text-center text-sm text-neutral-500">
            No promotion codes yet. Create one for your sales campaigns.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-100">
                  <th className="text-left py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase">Code</th>
                  <th className="text-left py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase">Discount</th>
                  <th className="text-left py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase">Plans</th>
                  <th className="text-left py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase">Usage</th>
                  <th className="text-left py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase">Expires</th>
                  <th className="text-left py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase">Status</th>
                  <th className="text-right py-3 px-4 text-[11px] font-semibold text-neutral-500 uppercase" />
                </tr>
              </thead>
              <tbody>
                {promotions.map(promo => (
                  <tr key={promo.id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-lavender-600" />
                        <span className="font-mono text-sm font-medium text-neutral-900">{promo.code}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-neutral-700">{promo.discount_label}</td>
                    <td className="py-3 px-4 text-sm text-neutral-600 capitalize">{promo.plan_types || 'all'}</td>
                    <td className="py-3 px-4 text-sm text-neutral-600">
                      {promo.times_redeemed}
                      {promo.max_redemptions != null ? ` / ${promo.max_redemptions}` : ''}
                    </td>
                    <td className="py-3 px-4 text-sm text-neutral-600">
                      {promo.expires_at ? new Date(promo.expires_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        'px-2 py-0.5 rounded-full text-xs font-medium',
                        promo.active ? 'bg-green-50 text-green-700' : 'bg-neutral-100 text-neutral-500',
                      )}>
                        {promo.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {promo.active && (
                        <button
                          type="button"
                          onClick={() => void handleDeactivate(promo)}
                          disabled={deactivatingId === promo.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deactivatingId === promo.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {createOpen && (
        <div className="fixed inset-0 z-[100] bg-neutral-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-neutral-100">
              <h3 className="text-lg font-semibold text-neutral-900">New promotion code</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-8 h-8 rounded-xl hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <label className="block text-sm">
                <span className="text-neutral-700 font-medium">Promo code</span>
                <input
                  required
                  value={form.code}
                  onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="LAUNCH20"
                  className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm font-mono uppercase"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                  <span className="text-neutral-700 font-medium">Discount type</span>
                  <select
                    value={form.discount_type}
                    onChange={e => setForm(p => ({ ...p, discount_type: e.target.value as 'percent' | 'amount' }))}
                    className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm"
                  >
                    <option value="percent">Percent off</option>
                    <option value="amount">Fixed amount (USD)</option>
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="text-neutral-700 font-medium">Value</span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.discount_value}
                    onChange={e => setForm(p => ({ ...p, discount_value: e.target.value }))}
                    className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm"
                  />
                </label>
              </div>

              <label className="block text-sm">
                <span className="text-neutral-700 font-medium">Duration</span>
                <select
                  value={form.duration}
                  onChange={e => setForm(p => ({ ...p, duration: e.target.value as typeof form.duration }))}
                  className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm"
                >
                  <option value="once">Once (first invoice)</option>
                  <option value="repeating">Repeating (months)</option>
                  <option value="forever">Forever</option>
                </select>
              </label>

              {form.duration === 'repeating' && (
                <label className="block text-sm">
                  <span className="text-neutral-700 font-medium">Months</span>
                  <input
                    type="number"
                    min="1"
                    value={form.duration_in_months}
                    onChange={e => setForm(p => ({ ...p, duration_in_months: e.target.value }))}
                    className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                  <span className="text-neutral-700 font-medium">Max redemptions (optional)</span>
                  <input
                    type="number"
                    min="1"
                    value={form.max_redemptions}
                    onChange={e => setForm(p => ({ ...p, max_redemptions: e.target.value }))}
                    className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-neutral-700 font-medium">Expires (optional)</span>
                  <input
                    type="date"
                    value={form.expires_at}
                    onChange={e => setForm(p => ({ ...p, expires_at: e.target.value }))}
                    className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm"
                  />
                </label>
              </div>

              <div className="p-3 rounded-xl border border-neutral-100 bg-neutral-50/80">
                <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.restrict_plans}
                    onChange={e => setForm(p => ({ ...p, restrict_plans: e.target.checked }))}
                    className="rounded border-neutral-300"
                  />
                  Restrict to specific plans
                </label>
                {form.restrict_plans && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {PLAN_OPTIONS.map(plan => (
                      <label key={plan.id} className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.plan_types.includes(plan.id)}
                          onChange={() => togglePlan(plan.id)}
                        />
                        {plan.label}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-neutral-200 text-sm text-neutral-700 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create in Stripe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Activity, AlertTriangle, Loader2, Lock, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdminAuth } from '@/hooks/useAdminAuth';

export const AdminLoginPage: React.FC = () => {
  const { login, error, clearError } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch {
      // error set in context
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting;

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lavender to-lavender-400 flex items-center justify-center">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-xl text-neutral-900">Requi SaaS</h1>
            <p className="text-sm text-neutral-400">Admin Portal</p>
          </div>
        </div>

        <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-600 leading-relaxed">
            Platform operator access only. This login is separate from the customer-facing Requi app.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-100 shadow-soft p-6">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-neutral-900 mb-1">Sign in</h2>
            <p className="text-sm text-neutral-500">Super Admin / SaaS owner credentials</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-neutral-600 mb-1.5">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-neutral-600 mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className={cn(
                'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all',
                'bg-gradient-to-r from-lavender to-lavender-500 text-neutral-900',
                'hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed',
              )}
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Sign in to Admin Portal
                </>
              )}
            </button>
          </form>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-neutral-400">
            <Lock className="w-3 h-3" />
            Secured with platform-admin authentication
          </p>
        </div>
      </div>
    </div>
  );
};

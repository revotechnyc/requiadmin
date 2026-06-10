import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle,
  Clock,
  Loader2,
  Lock,
  Search,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import {
  fetchPlatformCustomers,
  type PlatformCustomerOrg,
  type PlatformCustomerStats,
  type PlatformCustomerUser,
} from '@/lib/adminApi';

const PLAN_BADGE: Record<string, string> = {
  Enterprise: 'bg-amber-50 text-amber-700',
  Pro: 'bg-blue-50 text-blue-700',
  Standard: 'bg-neutral-100 text-neutral-600',
};

const ORG_STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-50 text-green-700',
  trial: 'bg-blue-50 text-blue-700',
  past_due: 'bg-red-50 text-red-700',
  canceled: 'bg-neutral-100 text-neutral-600',
  inactive: 'bg-neutral-100 text-neutral-500',
};

export const PlatformUsersSection: React.FC = () => {
  const [users, setUsers] = useState<PlatformCustomerUser[]>([]);
  const [organizations, setOrganizations] = useState<PlatformCustomerOrg[]>([]);
  const [stats, setStats] = useState<PlatformCustomerStats>({
    total_users: 0,
    active: 0,
    pending: 0,
    suspended: 0,
    total_organizations: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPlatformCustomers({
        q: searchQuery.trim() || undefined,
        plan: planFilter,
      });
      setUsers(data.users);
      setOrganizations(data.organizations);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users and organizations');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, planFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, searchQuery ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [loadData, searchQuery, planFilter]);

  const statCards = [
    { label: 'Total Users', value: stats.total_users, icon: Users },
    { label: 'Active', value: stats.active, icon: CheckCircle },
    { label: 'Pending', value: stats.pending, icon: Clock },
    { label: 'Suspended', value: stats.suspended, icon: XCircle },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2">
              <s.icon className="w-4 h-4 text-neutral-400" />
              <span className="text-xs text-neutral-500">{s.label}</span>
            </div>
            <p className="text-xl font-bold text-neutral-900 mt-1">
              {loading ? '—' : s.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-sm border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-lavender/30"
          />
        </div>
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-lavender/30"
        >
          <option value="all">All Plans</option>
          <option value="standard">Standard</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-neutral-400">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center text-sm text-neutral-400">
            No users match your search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-neutral-100">
                  {['User', 'Organization', 'Plan', 'Role', 'Status', 'MFA', 'Last Login' /* Actions — coming soon */].map((h) => (
                    <th
                      key={h}
                      className="text-left py-3 px-4 text-[11px] font-medium text-neutral-400 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-lavender to-softblue flex items-center justify-center">
                          <span className="text-[10px] font-bold text-neutral-900">
                            {(user.name || user.email).charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-neutral-900">{user.name}</p>
                          <p className="text-[10px] text-neutral-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600">{user.org}</td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          PLAN_BADGE[user.plan || ''] || 'bg-neutral-100 text-neutral-600',
                        )}
                      >
                        {user.plan || '—'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600">{user.role}</td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          user.status === 'active'
                            ? 'bg-green-50 text-green-700'
                            : user.status === 'pending'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700',
                        )}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {user.mfa ? (
                        <Lock className="w-3.5 h-3.5 text-green-500" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-neutral-300" />
                      )}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-neutral-400">
                      {user.last_login || '—'}
                    </td>
                    {/* Edit action — disabled until customer user management API is ready
                    <td className="py-3 px-4">
                      <button className="text-[10px] text-lavender-600 hover:text-lavender-800 font-medium">
                        Edit
                      </button>
                    </td>
                    */}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">
          Organizations
          {!loading && (
            <span className="ml-2 text-xs font-normal text-neutral-400">
              ({stats.total_organizations})
            </span>
          )}
        </h3>
        {loading ? (
          <div className="flex items-center justify-center py-10 text-neutral-400">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Loading organizations...
          </div>
        ) : organizations.length === 0 ? (
          <p className="text-sm text-neutral-400 text-center py-10">
            No organizations match your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-neutral-100">
                  {['Org', 'Plan', 'Users', 'MRR', 'Status', 'Industry'].map((h) => (
                    <th
                      key={h}
                      className="text-left py-2 px-3 text-[11px] font-medium text-neutral-400 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => (
                  <tr
                    key={org.id}
                    className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50"
                  >
                    <td className="py-2 px-3 text-xs font-medium text-neutral-900">{org.name}</td>
                    <td className="py-2 px-3">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          PLAN_BADGE[org.plan || ''] || 'bg-neutral-100 text-neutral-600',
                        )}
                      >
                        {org.plan || '—'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs text-neutral-600">{org.users}</td>
                    <td className="py-2 px-3 text-xs font-medium text-neutral-900">
                      ${org.mrr.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-medium',
                          ORG_STATUS_BADGE[org.status] || 'bg-neutral-100 text-neutral-600',
                        )}
                      >
                        {org.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs text-neutral-500">{org.industry}</td>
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

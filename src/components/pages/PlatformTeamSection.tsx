import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  Clock,
  Copy,
  Loader2,
  PenLine,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import {
  deactivatePlatformTeamMember,
  fetchPlatformTeam,
  invitePlatformTeamMember,
  type PlatformTeamMember,
  type TeamInviteResult,
} from '@/lib/adminApi';
import { INVITEABLE_ROLES } from '@/lib/platformRoles';

const ROLE_BADGE: Record<string, string> = {
  super_admin: 'bg-amber-50 text-amber-800 border-amber-100',
  sales: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  blog_writer: 'bg-blue-50 text-blue-700 border-blue-100',
  blog_editor: 'bg-violet-50 text-violet-700 border-violet-100',
  blog_admin: 'bg-lavender-50 text-lavender-800 border-lavender-100',
};

export const PlatformTeamSection: React.FC = () => {
  const [members, setMembers] = useState<PlatformTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<TeamInviteResult | null>(null);
  const [form, setForm] = useState({
    email: '',
    first_name: '',
    last_name: '',
    role: 'blog_writer',
    password: '',
    useCustomPassword: false,
  });

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPlatformTeam();
      setMembers(data.members);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load team');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const filtered = members.filter((m) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      m.email.toLowerCase().includes(q) ||
      m.display_name.toLowerCase().includes(q) ||
      (m.role_label || m.role).toLowerCase().includes(q)
    );
  });

  const stats = {
    total: members.length,
    active: members.filter((m) => m.is_active).length,
    blog: members.filter((m) => m.role.startsWith('blog_')).length,
    sales: members.filter((m) => m.role === 'sales').length,
    superAdmins: members.filter((m) => m.role === 'super_admin').length,
  };

  const resetInviteForm = () => {
    setForm({
      email: '',
      first_name: '',
      last_name: '',
      role: 'blog_writer',
      password: '',
      useCustomPassword: false,
    });
    setInviteError(null);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteSubmitting(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      const result = await invitePlatformTeamMember({
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name || undefined,
        role: form.role,
        password: form.useCustomPassword && form.password ? form.password : undefined,
      });
      setInviteSuccess(result);
      resetInviteForm();
      await loadTeam();
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Invite failed');
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleDeactivate = async (member: PlatformTeamMember) => {
    if (member.role === 'super_admin') return;
    if (!window.confirm(`Deactivate ${member.display_name}? They will not be able to sign in.`)) return;
    try {
      await deactivatePlatformTeamMember(member.id);
      await loadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate');
    }
  };

  const copyPassword = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">Platform Team</h3>
          <p className="text-sm text-neutral-500 mt-1">
            Invite blog and content team members with role-based access. The Blog module tab will be
            enabled for these roles in a follow-up release.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setInviteOpen(true);
            setInviteSuccess(null);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-lavender to-lavender-500 text-neutral-900 hover:shadow-md"
        >
          <UserPlus className="w-4 h-4" />
          Invite team member
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total members', value: stats.total, icon: Users },
          { label: 'Active', value: stats.active, icon: CheckCircle },
          { label: 'Blog team', value: stats.blog, icon: BookOpen },
          { label: 'Super Admins', value: stats.superAdmins, icon: PenLine },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2">
              <s.icon className="w-4 h-4 text-neutral-400" />
              <span className="text-xs text-neutral-500">{s.label}</span>
            </div>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 bg-lavender-50/50 border-lavender-100">
        <p className="text-xs font-medium text-lavender-900 mb-2">Inviteable roles</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {INVITEABLE_ROLES.map((r) => (
            <div key={r.id} className="text-[11px] text-neutral-600">
              <span className="font-semibold text-neutral-800">{r.label}</span>
              <p className="mt-0.5 text-neutral-500">{r.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        <input
          type="text"
          placeholder="Search team..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-sm border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-lavender/30"
        />
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-lavender-500" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="border-b border-neutral-100">
                  {['Member', 'Role', 'Status', 'Invited by', 'Last login', 'Actions'].map((h) => (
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
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-neutral-400">
                      No team members found
                    </td>
                  </tr>
                ) : (
                  filtered.map((member) => (
                    <tr
                      key={member.id}
                      className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-lavender to-softblue flex items-center justify-center">
                            <span className="text-[10px] font-bold text-neutral-900">
                              {(member.display_name || member.email).charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-neutral-900">{member.display_name}</p>
                            <p className="text-[10px] text-neutral-400">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-medium border',
                            ROLE_BADGE[member.role] || 'bg-neutral-100 text-neutral-600',
                          )}
                        >
                          {member.role_label || member.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-medium',
                            member.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700',
                          )}
                        >
                          {member.is_active ? 'active' : 'inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-500">
                        {member.invited_by_name || '—'}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-neutral-400">
                        {member.last_login
                          ? new Date(member.last_login).toLocaleDateString()
                          : 'Never'}
                      </td>
                      <td className="py-3 px-4">
                        {member.role !== 'super_admin' && member.is_active && (
                          <button
                            type="button"
                            onClick={() => void handleDeactivate(member)}
                            className="text-[10px] text-red-600 hover:text-red-800 font-medium"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <Card variant="default" className="w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-base font-semibold text-neutral-900">Invite team member</h4>
              <button
                type="button"
                onClick={() => {
                  setInviteOpen(false);
                  setInviteSuccess(null);
                }}
                className="w-8 h-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>

            {inviteSuccess ? (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-green-50 border border-green-100">
                  <p className="text-sm font-medium text-green-800">Invitation created</p>
                  <p className="text-xs text-green-700 mt-1">{inviteSuccess.message}</p>
                  <p className="text-xs text-neutral-600 mt-2">
                    <strong>{inviteSuccess.display_name}</strong> ({inviteSuccess.email}) —{' '}
                    {inviteSuccess.role_label}
                  </p>
                </div>
                {inviteSuccess.temporary_password && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                    <p className="text-xs font-medium text-amber-900 mb-1">Temporary password (copy now)</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-sm font-mono bg-white px-2 py-1 rounded border border-amber-200">
                        {inviteSuccess.temporary_password}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyPassword(inviteSuccess.temporary_password!)}
                        className="p-2 rounded-lg hover:bg-amber-100"
                        title="Copy"
                      >
                        <Copy className="w-4 h-4 text-amber-700" />
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setInviteOpen(false);
                    setInviteSuccess(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">First name</label>
                    <input
                      required
                      value={form.first_name}
                      onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-lavender/30"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Last name</label>
                    <input
                      value={form.last_name}
                      onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-lavender/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-lavender/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-lavender/30"
                  >
                    {INVITEABLE_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {INVITEABLE_ROLES.find((r) => r.id === form.role)?.description}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-neutral-600">
                  <input
                    type="checkbox"
                    checked={form.useCustomPassword}
                    onChange={(e) => setForm((f) => ({ ...f, useCustomPassword: e.target.checked }))}
                  />
                  Set initial password manually (otherwise a temporary password is generated)
                </label>
                {form.useCustomPassword && (
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">Password</label>
                    <input
                      type="password"
                      minLength={8}
                      required={form.useCustomPassword}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-lavender/30"
                    />
                  </div>
                )}
                {inviteError && (
                  <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{inviteError}</p>
                )}
                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-lavender to-lavender-500 text-sm font-medium disabled:opacity-60"
                >
                  {inviteSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Send invite
                    </>
                  )}
                </button>
              </form>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

/** Read-only team view for invited blog roles until Blog tab ships. */
export const PlatformTeamMemberView: React.FC = () => (
  <Card className="p-8 text-center max-w-lg mx-auto">
    <Clock className="w-10 h-10 text-lavender-500 mx-auto mb-3" />
    <h3 className="text-lg font-semibold text-neutral-900 mb-2">Blog tools coming soon</h3>
    <p className="text-sm text-neutral-500">
      You are signed in as a blog team member. Content editing and publishing will appear here in the
      Blog tab once that module is released.
    </p>
  </Card>
);

/**
 * Requi SaaS Management Dashboard
 * THIS IS A SEPARATE ADMIN PORTAL — NOT part of the main app
 * Requires separate super-admin login (isolated from customer-facing app)
 * DevOps: Deploy on separate subdomain (admin.requi.health) with its own auth
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Users, CreditCard, BarChart3, ToggleLeft,
  Bell, Shield, Plug, Headphones, Settings, LogOut, Search, UserPlus, BookOpen,
  Activity, Tag,
  CheckCircle, XCircle,
  Lock, RefreshCw, Key, Globe,
  Cpu, Webhook, MessageSquare, Hash,
  Clock, Server,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { navAllowedForRole, PLATFORM_ROLE_LABELS, isSuperAdmin, defaultSectionForRole } from '@/lib/platformRoles';
import { PlatformTeamSection, PlatformTeamMemberView } from '@/components/pages/PlatformTeamSection';
import { PlatformBlogSection } from '@/components/pages/PlatformBlogSection';
import { PlatformUsersSection } from '@/components/pages/PlatformUsersSection';
import { PlatformOverviewSection } from '@/components/pages/PlatformOverviewSection';
import { PlatformBillingSection } from '@/components/pages/PlatformBillingSection';
import { PlatformAnalyticsSection } from '@/components/pages/PlatformAnalyticsSection';
import { PlatformPromotionsSection } from '@/components/pages/PlatformPromotionsSection';

// ==========================
// TYPES
// ==========================
type SectionKey =
  | 'overview' | 'users' | 'teams' | 'blog' | 'promotions' | 'billing' | 'analytics' | 'features'
  | 'notifications' | 'security' | 'integrations' | 'support' | 'settings';

// ==========================
// MOCK DATA
// ==========================

const AUDIT_LOGS = [
  { id: 'AUD-001', user: 'Sarah Chen', action: 'User invited', target: 'james@pinnacle.io', timestamp: '2026-05-15 09:23:14', ip: '203.0.113.42', severity: 'info' },
  { id: 'AUD-002', user: 'System', action: 'Payment failed', target: 'Meridian Health — $1,500', timestamp: '2026-05-14 14:01:33', ip: 'stripe-webhook', severity: 'critical' },
  { id: 'AUD-003', user: 'Michael Torres', action: 'Framework deleted', target: 'HIPAA-v2.1', timestamp: '2026-05-14 11:45:02', ip: '198.51.100.28', severity: 'warning' },
  { id: 'AUD-004', user: 'System', action: 'Login blocked', target: 'liam@horizon.med — 5 failed attempts', timestamp: '2026-05-13 22:18:47', ip: '192.0.2.156', severity: 'critical' },
  { id: 'AUD-005', user: 'Emma Wilson', action: 'Document uploaded', target: 'audit-report-may-2026.pdf', timestamp: '2026-05-13 16:30:19', ip: '198.51.100.17', severity: 'info' },
  { id: 'AUD-006', user: 'System', action: 'Plan upgraded', target: 'Bayview Medical: Pro → Enterprise', timestamp: '2026-05-12 08:14:55', ip: 'stripe-webhook', severity: 'info' },
  { id: 'AUD-007', user: 'Olivia Park', action: 'API key regenerated', target: 'pk_live_****wxyz', timestamp: '2026-05-11 13:22:40', ip: '203.0.113.91', severity: 'warning' },
  { id: 'AUD-008', user: 'System', action: 'Backup completed', target: 'Daily snapshot — 2.4GB', timestamp: '2026-05-10 03:00:00', ip: 'internal', severity: 'info' },
];

const FEATURE_TOGGLES = [
  { id: 'feat-intelligence', name: 'AI Compliance Q&A', standard: true, pro: true, enterprise: true },
  { id: 'feat-tasks', name: 'Task Management', standard: false, pro: true, enterprise: true },
  { id: 'feat-dashboard', name: 'Dashboard', standard: false, pro: true, enterprise: true },
  { id: 'feat-scoring', name: 'Compliance Scoring', standard: false, pro: true, enterprise: true },
  { id: 'feat-integrations', name: 'Integrations', standard: false, pro: true, enterprise: true },
  { id: 'feat-salesforce', name: 'Salesforce Integration', standard: false, pro: false, enterprise: true },
  { id: 'feat-blog', name: 'Blog Management', standard: false, pro: true, enterprise: true },
  { id: 'feat-audit', name: 'Audit Trail', standard: false, pro: false, enterprise: true },
  { id: 'feat-agents', name: 'AI Agent Swarm', standard: false, pro: false, enterprise: true },
  { id: 'feat-gap', name: 'Live Gap Detection', standard: false, pro: false, enterprise: true },
];

const SUPPORT_TICKETS = [
  { id: 'TKT-001', subject: 'Integration with Epic EHR failing', org: 'Acme Health', priority: 'high', status: 'open', created: '2026-05-14', assignee: 'Support Team A' },
  { id: 'TKT-002', subject: 'HIPAA framework question', org: 'Green Valley', priority: 'medium', status: 'open', created: '2026-05-13', assignee: 'Support Team B' },
  { id: 'TKT-003', subject: 'Billing address update needed', org: 'Bayview Medical', priority: 'low', status: 'resolved', created: '2026-05-10', assignee: 'Billing Team' },
  { id: 'TKT-004', subject: 'Document upload timeout', org: 'Pinnacle Systems', priority: 'high', status: 'in_progress', created: '2026-05-12', assignee: 'Engineering' },
  { id: 'TKT-005', subject: 'Role change request', org: 'Sunrise Clinic', priority: 'medium', status: 'open', created: '2026-05-11', assignee: 'Support Team A' },
  { id: 'TKT-006', subject: 'SSO configuration help', org: 'Peak Wellness', priority: 'high', status: 'open', created: '2026-05-15', assignee: 'Engineering' },
  { id: 'TKT-007', subject: 'User offboarding', org: 'Meridian Health', priority: 'low', status: 'resolved', created: '2026-05-08', assignee: 'Support Team B' },
  { id: 'TKT-008', subject: 'API rate limit increase', org: 'Horizon Medical', priority: 'medium', status: 'open', created: '2026-05-09', assignee: 'Engineering' },
];

const NOTIFICATIONS = [
  { id: 'N-001', type: 'billing', title: 'Payment failed — Meridian Health', message: 'Invoice INV-2026-004 ($1,500) failed. Card expired.', severity: 'critical', timestamp: '2026-05-14 14:01', read: false },
  { id: 'N-002', type: 'security', title: 'Login blocked — Horizon Medical', message: '5 consecutive failed login attempts.', severity: 'critical', timestamp: '2026-05-13 22:18', read: false },
  { id: 'N-003', type: 'system', title: 'Trial ending — Riverside Care', message: '7-day trial expires in 3 days. Convert to paid?', severity: 'warning', timestamp: '2026-05-13 10:00', read: false },
  { id: 'N-004', type: 'billing', title: 'New Enterprise subscription', message: 'Peak Wellness upgraded to Enterprise ($3,500/mo).', severity: 'info', timestamp: '2026-05-12 08:14', read: true },
  { id: 'N-005', type: 'user', title: 'New user registered', message: 'Noah Thompson joined Meridian Health as SEO.', severity: 'info', timestamp: '2026-05-05 09:30', read: true },
  { id: 'N-006', type: 'security', title: 'SSL cert expiring', message: '*.requi.health cert expires in 14 days.', severity: 'warning', timestamp: '2026-05-10 03:00', read: true },
];

// ==========================
// SECTION NAVIGATION
// ==========================

const NAV_ITEMS: { id: SectionKey; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users & Orgs', icon: Users },
  { id: 'teams', label: 'Team', icon: UserPlus },
  { id: 'blog', label: 'Blog', icon: BookOpen },
  { id: 'promotions', label: 'Promotions', icon: Tag },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'features', label: 'Features', icon: ToggleLeft },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'support', label: 'Support', icon: Headphones },
  { id: 'settings', label: 'Settings', icon: Settings },
];

// ==========================
// MAIN DASHBOARD COMPONENT
// ==========================

export const SaaSAdminPage: React.FC = () => {
  const { admin, logout } = useAdminAuth();
  const superAdmin = isSuperAdmin(admin?.role);
  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => navAllowedForRole(admin?.role).includes(item.id)),
    [admin?.role],
  );
  const defaultSection: SectionKey = defaultSectionForRole(admin?.role) as SectionKey;
  const [activeSection, setActiveSection] = useState<SectionKey>(defaultSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [ticketFilter, setTicketFilter] = useState('all');

  const unreadNotifications = NOTIFICATIONS.filter(n => !n.read).length;
  const adminInitial = (admin?.display_name?.trim()?.[0] || admin?.email?.[0] || 'A').toUpperCase();
  const roleLabel = admin?.role_label || PLATFORM_ROLE_LABELS[admin?.role || ''] || 'Admin';
  const adminLabel = admin?.display_name
    ? `${admin.display_name} (${roleLabel})`
    : roleLabel;

  useEffect(() => {
    if (!navAllowedForRole(admin?.role).includes(activeSection)) {
      setActiveSection(defaultSectionForRole(admin?.role) as SectionKey);
    }
  }, [admin?.role, activeSection]);

  // ==========================
  // SECTION 5: FEATURES
  // ==========================
  const FeaturesSection = () => (
    <div className="space-y-6">
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Feature Toggles by Plan</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead>
              <tr className="border-b border-neutral-100">
                <th className="text-left py-2.5 px-3 text-[11px] font-medium text-neutral-400 uppercase">Feature</th>
                <th className="text-center py-2.5 px-3 text-[11px] font-medium text-neutral-500 uppercase">Standard</th>
                <th className="text-center py-2.5 px-3 text-[11px] font-medium text-blue-600 uppercase">Pro</th>
                <th className="text-center py-2.5 px-3 text-[11px] font-medium text-amber-600 uppercase">Enterprise</th>
                <th className="text-left py-2.5 px-3 text-[11px] font-medium text-neutral-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {FEATURE_TOGGLES.map(feat => (
                <tr key={feat.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-2.5 px-3 text-xs font-medium text-neutral-900">{feat.name}</td>
                  <td className="py-2.5 px-3 text-center">
                    {feat.standard ? <CheckCircle className="w-4 h-4 text-green-500 mx-auto" /> : <XCircle className="w-4 h-4 text-neutral-300 mx-auto" />}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {feat.pro ? <CheckCircle className="w-4 h-4 text-green-500 mx-auto" /> : <XCircle className="w-4 h-4 text-neutral-300 mx-auto" />}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {feat.enterprise ? <CheckCircle className="w-4 h-4 text-green-500 mx-auto" /> : <XCircle className="w-4 h-4 text-neutral-300 mx-auto" />}
                  </td>
                  <td className="py-2.5 px-3">
                    <button className="text-[10px] text-lavender-600 hover:text-lavender-800 font-medium">Configure</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 6: NOTIFICATIONS
  // ==========================
  const NotificationsSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Unread', value: unreadNotifications.toString(), icon: Bell, color: 'text-red-600' },
          { label: 'Billing', value: '2', icon: CreditCard },
          { label: 'Security', value: '2', icon: Shield },
          { label: 'System', value: '2', icon: Server },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className={cn('text-xl font-bold mt-1', s.color || 'text-neutral-900')}>{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-900">Notification Center</h3>
        </div>
        <div className="divide-y divide-neutral-50">
          {NOTIFICATIONS.map(n => (
            <div key={n.id} className={cn('p-4 flex items-start gap-3', !n.read && 'bg-lavender-50/30')}>
              <div className={cn('w-2 h-2 rounded-full mt-1.5 flex-shrink-0',
                n.severity === 'critical' ? 'bg-red-500' : n.severity === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
              )} />
              <div className="flex-1 min-w-0">
                <p className={cn('text-xs font-medium', !n.read ? 'text-neutral-900' : 'text-neutral-600')}>{n.title}</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">{n.message}</p>
                <p className="text-[10px] text-neutral-300 mt-1">{n.timestamp}</p>
              </div>
              {!n.read && <span className="w-2 h-2 rounded-full bg-lavender-500 flex-shrink-0" />}
            </div>
          ))}
        </div>
      </Card>

      {/* Alert Configuration */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Alert Thresholds</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'Failed Payment', threshold: '1 attempt', channel: 'Email + In-App', status: 'Active' },
            { label: 'Login Attempts', threshold: '5 failures / 5min', channel: 'Email', status: 'Active' },
            { label: 'API Latency', threshold: '> 500ms', channel: 'In-App', status: 'Active' },
            { label: 'Disk Usage', threshold: '> 85%', channel: 'Email + Slack', status: 'Active' },
          ].map(a => (
            <div key={a.label} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
              <p className="text-xs font-medium text-neutral-700">{a.label}</p>
              <p className="text-[11px] text-neutral-400">Threshold: {a.threshold}</p>
              <p className="text-[11px] text-neutral-400">Channel: {a.channel}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 7: SECURITY
  // ==========================
  const SecuritySection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: '2FA Enabled', value: '68%', icon: Lock },
          { label: 'SSO Orgs', value: '3', icon: Globe },
          { label: 'Failed Logins (24h)', value: '12', icon: XCircle },
          { label: 'API Keys Active', value: '24', icon: Key },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-100">
          <h3 className="text-sm font-semibold text-neutral-900">Audit Log</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['ID', 'User', 'Action', 'Target', 'Time', 'IP', 'Severity'].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {AUDIT_LOGS.map(log => (
                <tr key={log.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{log.id}</td>
                  <td className="py-2.5 px-4 text-xs text-neutral-700">{log.user}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">{log.action}</td>
                  <td className="py-2.5 px-4 text-[11px] text-neutral-500">{log.target}</td>
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{log.timestamp}</td>
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{log.ip}</td>
                  <td className="py-2.5 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      log.severity === 'critical' ? 'bg-red-50 text-red-700' :
                      log.severity === 'warning' ? 'bg-amber-50 text-amber-700' :
                      'bg-green-50 text-green-700'
                    )}>{log.severity}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">2FA & SSO Settings</h3>
          <div className="space-y-3">
            {[
              { name: 'Require 2FA for Admins', enabled: true },
              { name: 'Require 2FA for all users', enabled: false },
              { name: 'SSO via SAML 2.0', enabled: true },
              { name: 'SSO via OIDC', enabled: true },
              { name: 'Password expiry (90 days)', enabled: true },
            ].map(s => (
              <div key={s.name} className="flex items-center justify-between py-2">
                <span className="text-xs text-neutral-700">{s.name}</span>
                <div className={cn('w-9 h-5 rounded-full flex items-center px-0.5 transition-colors',
                  s.enabled ? 'bg-lavender-500' : 'bg-neutral-200'
                )}>
                  <div className={cn('w-4 h-4 rounded-full bg-white shadow-sm transition-transform',
                    s.enabled ? 'translate-x-4' : 'translate-x-0'
                  )} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">API Key Management</h3>
          <div className="space-y-3">
            {[
              { key: 'pk_live_****wxyz', name: 'Production Key', created: '2026-01-15', lastUsed: '2026-05-15' },
              { key: 'pk_test_****abcd', name: 'Test Key', created: '2026-01-15', lastUsed: '2026-05-14' },
              { key: 'sk_live_****7890', name: 'Stripe Webhook', created: '2026-02-01', lastUsed: '2026-05-15' },
            ].map(k => (
              <div key={k.key} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-neutral-700">{k.name}</p>
                  <button className="text-[10px] text-red-500 hover:text-red-700">Revoke</button>
                </div>
                <p className="text-[11px] text-neutral-400">{k.key}</p>
                <p className="text-[10px] text-neutral-300">Last used: {k.lastUsed}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  // ==========================
  // SECTION 8: INTEGRATIONS
  // ==========================
  const IntegrationsSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Connected', value: '5', icon: Plug },
          { label: 'API Calls (24h)', value: '48,290', icon: Cpu },
          { label: 'Webhooks Active', value: '12', icon: Webhook },
          { label: 'Pending Setup', value: '3', icon: Clock },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { name: 'Microsoft 365', type: 'OAuth 2.0', status: 'active', calls: '12,400', endpoints: ['Teams', 'Outlook', 'OneDrive'] },
          { name: 'Google Workspace', type: 'OAuth 2.0', status: 'active', calls: '8,900', endpoints: ['Gmail', 'Drive', 'Calendar'] },
          { name: 'Stripe', type: 'Webhook', status: 'active', calls: '15,600', endpoints: ['Payments', 'Invoices', 'Subscriptions'] },
          { name: 'Salesforce', type: 'REST API', status: 'pending', calls: '0', endpoints: ['Accounts', 'Contacts', 'Opportunities'] },
          { name: 'SendGrid', type: 'SMTP API', status: 'active', calls: '6,800', endpoints: ['Email', 'Templates'] },
          { name: 'Zapier', type: 'Webhook', status: 'active', calls: '4,590', endpoints: ['Triggers', 'Actions'] },
        ].map(int => (
          <Card key={int.name} className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-neutral-900">{int.name}</h4>
              <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                int.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
              )}>{int.status}</span>
            </div>
            <p className="text-[11px] text-neutral-400 mb-2">{int.type}</p>
            <p className="text-xs text-neutral-600 mb-3">{int.calls} calls / 24h</p>
            <div className="flex flex-wrap gap-1">
              {int.endpoints.map(e => (
                <span key={e} className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500 text-[10px]">{e}</span>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Webhook Configuration</h3>
        <div className="space-y-3">
          {[
            { event: 'payment.succeeded', url: 'https://api.requi.health/webhooks/stripe/success', status: 'active' },
            { event: 'payment.failed', url: 'https://api.requi.health/webhooks/stripe/failed', status: 'active' },
            { event: 'user.created', url: 'https://api.requi.health/webhooks/users/new', status: 'active' },
            { event: 'subscription.cancelled', url: 'https://api.requi.health/webhooks/billing/cancel', status: 'active' },
          ].map(wh => (
            <div key={wh.event} className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 border border-neutral-100">
              <div>
                <p className="text-xs font-medium text-neutral-700">{wh.event}</p>
                <p className="text-[10px] text-neutral-400">{wh.url}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[10px] font-medium">{wh.status}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 9: SUPPORT
  // ==========================
  const SupportSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Open Tickets', value: '5', icon: MessageSquare },
          { label: 'In Progress', value: '2', icon: RefreshCw },
          { label: 'Resolved (30d)', value: '18', icon: CheckCircle },
          { label: 'Avg Response', value: '2.4h', icon: Clock },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input type="text" placeholder="Search tickets..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-sm border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-lavender/30" />
        </div>
        <select value={ticketFilter} onChange={e => setTicketFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-lavender/30">
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['ID', 'Subject', 'Organization', 'Priority', 'Status', 'Created', 'Assignee'].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUPPORT_TICKETS.filter(t => ticketFilter === 'all' || t.status === ticketFilter).map(t => (
                <tr key={t.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{t.id}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">{t.subject}</td>
                  <td className="py-2.5 px-4 text-xs text-neutral-600">{t.org}</td>
                  <td className="py-2.5 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      t.priority === 'high' ? 'bg-red-50 text-red-700' :
                      t.priority === 'medium' ? 'bg-amber-50 text-amber-700' :
                      'bg-neutral-100 text-neutral-600'
                    )}>{t.priority}</span>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      t.status === 'open' ? 'bg-blue-50 text-blue-700' :
                      t.status === 'in_progress' ? 'bg-amber-50 text-amber-700' :
                      'bg-green-50 text-green-700'
                    )}>{t.status}</span>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-neutral-400">{t.created}</td>
                  <td className="py-2.5 px-4 text-xs text-neutral-500">{t.assignee}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 10: SETTINGS
  // ==========================
  const SettingsSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Platform Branding</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Platform Name</label>
              <input type="text" defaultValue="Requi Health" className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Support Email</label>
              <input type="email" defaultValue="support@requi.health" className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Primary Domain</label>
              <input type="text" defaultValue="requi.health" className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Environment</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Environment</label>
              <select defaultValue="production" className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100">
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Maintenance Mode</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-5 rounded-full bg-neutral-200 flex items-center px-0.5">
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </div>
                <span className="text-xs text-neutral-500">Off</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Log Level</label>
              <select defaultValue="info" className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100">
                <option value="debug">Debug</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Trial Settings</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Trial Duration</label>
              <input type="number" defaultValue={14} className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-lavender-300 focus:ring-2 focus:ring-lavender-100" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Require Credit Card</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-5 rounded-full bg-neutral-200 flex items-center px-0.5">
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </div>
                <span className="text-xs text-neutral-500">No — free trial without card</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Auto-downgrade on expiry</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-5 rounded-full bg-lavender-500 flex items-center px-0.5">
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm translate-x-4" />
                </div>
                <span className="text-xs text-neutral-500">Yes — downgrade to free</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Danger Zone</h3>
          <div className="space-y-3">
            <div className="p-3 rounded-xl border border-red-100 bg-red-50">
              <p className="text-xs font-medium text-red-700">Purge all data</p>
              <p className="text-[10px] text-red-500">This will delete all customer data irreversibly.</p>
              <button className="mt-2 px-3 py-1.5 rounded-lg bg-red-600 text-white text-[10px] font-medium hover:bg-red-700">Purge Data</button>
            </div>
            <div className="p-3 rounded-xl border border-amber-100 bg-amber-50">
              <p className="text-xs font-medium text-amber-700">Export all data</p>
              <p className="text-[10px] text-amber-500">Download full database export.</p>
              <button className="mt-2 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-[10px] font-medium hover:bg-amber-700">Export</button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  // ==========================
  // SECTION RENDERER
  // ==========================
  const TeamsSection = () => (superAdmin ? <PlatformTeamSection /> : <PlatformTeamMemberView />);
  const BlogSection = () => (<PlatformBlogSection />);

  const renderSection = () => {
    switch (activeSection) {
      case 'overview': return <PlatformOverviewSection />;
      case 'users': return <PlatformUsersSection />;
      case 'teams': return <TeamsSection />;
      case 'blog': return <BlogSection />;
      case 'promotions': return <PlatformPromotionsSection />;
      case 'billing': return <PlatformBillingSection />;
      case 'analytics': return <PlatformAnalyticsSection />;
      case 'features': return <FeaturesSection />;
      case 'notifications': return <NotificationsSection />;
      case 'security': return <SecuritySection />;
      case 'integrations': return <IntegrationsSection />;
      case 'support': return <SupportSection />;
      case 'settings': return <SettingsSection />;
      default: return <PlatformOverviewSection />;
    }
  };

  // ==========================
  // MAIN RENDER
  // ==========================
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-50">
      {/* LEFT SIDEBAR */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={cn(
        'fixed lg:static inset-y-0 left-0 z-50',
        'w-56 bg-white border-r border-neutral-100 flex flex-col',
        'transform transition-transform duration-300',
        'lg:transform-none',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        {/* Header */}
        <div className="p-4 border-b border-neutral-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-lavender to-lavender-400 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-neutral-900">Requi SaaS</h1>
              <p className="text-[10px] text-neutral-400">Admin Portal</p>
            </div>
          </div>
          <div className="mt-3 px-2 py-1.5 rounded-lg bg-red-50 border border-red-100">
            <p className="text-[10px] text-red-600 font-medium flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Separate from customer app
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
          {visibleNav.map(item => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button key={item.id} onClick={() => { setActiveSection(item.id); setSidebarOpen(false); }}
                className={cn('w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all',
                  isActive ? 'bg-lavender-50 text-lavender-700' : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-700'
                )}>
                <Icon className={cn('w-4 h-4 flex-shrink-0', isActive ? 'text-lavender-500' : 'text-neutral-400')} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.id === 'notifications' && unreadNotifications > 0 && (
                  <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center">{unreadNotifications}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-neutral-100">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-neutral-400 hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="flex-shrink-0 h-14 bg-white border-b border-neutral-100 flex items-center gap-3 px-4 lg:px-6">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden w-8 h-8 rounded-lg hover:bg-neutral-50 flex items-center justify-center">
            <Hash className="w-4 h-4 text-neutral-600" />
          </button>
          <h2 className="text-sm font-semibold text-neutral-900 capitalize">{activeSection.replace('-', ' ')}</h2>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <button className="relative w-8 h-8 rounded-lg hover:bg-neutral-50 flex items-center justify-center">
              <Bell className="w-4 h-4 text-neutral-400" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>
            <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-neutral-50">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-lavender to-softblue flex items-center justify-center">
                <span className="text-[10px] font-bold text-neutral-900">{adminInitial}</span>
              </div>
              <span className="text-xs text-neutral-600 hidden sm:inline">{adminLabel}</span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="max-w-6xl mx-auto px-4 lg:px-6 py-6">
            {renderSection()}
          </div>
        </div>
      </main>
    </div>
  );
};

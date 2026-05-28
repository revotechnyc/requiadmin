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
  ArrowUpRight, ArrowDownRight, UserMinus, Activity,
  DollarSign, TrendingUp, AlertTriangle, CheckCircle, XCircle,
  Lock, Unlock, RefreshCw, Key, Globe,
  Cpu, Webhook, MessageSquare, Hash,
  Clock, Zap, Server, HardDrive, Wifi
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { navAllowedForRole, PLATFORM_ROLE_LABELS, isSuperAdmin } from '@/lib/platformRoles';
import { PlatformTeamSection, PlatformTeamMemberView } from '@/components/pages/PlatformTeamSection';
import { PlatformBlogSection } from '@/components/pages/PlatformBlogSection';

// ==========================
// TYPES
// ==========================
type SectionKey =
  | 'overview' | 'users' | 'teams' | 'blog' | 'billing' | 'analytics' | 'features'
  | 'notifications' | 'security' | 'integrations' | 'support' | 'settings';

interface MetricCardProps {
  title: string;
  value: string;
  change: number;
  icon: React.ElementType;
  prefix?: string;
  suffix?: string;
}

// ==========================
// MOCK DATA
// ==========================

const REVENUE_DATA = [
  { month: 'Jan', mrr: 42000, arr: 504000 },
  { month: 'Feb', mrr: 45000, arr: 540000 },
  { month: 'Mar', mrr: 48000, arr: 576000 },
  { month: 'Apr', mrr: 51000, arr: 612000 },
  { month: 'May', mrr: 49000, arr: 588000 },
  { month: 'Jun', mrr: 55000, arr: 660000 },
  { month: 'Jul', mrr: 58000, arr: 696000 },
  { month: 'Aug', mrr: 62000, arr: 744000 },
  { month: 'Sep', mrr: 65000, arr: 780000 },
  { month: 'Oct', mrr: 71000, arr: 852000 },
  { month: 'Nov', mrr: 74000, arr: 888000 },
  { month: 'Dec', mrr: 78000, arr: 936000 },
];

const USER_GROWTH_DATA = [
  { month: 'Jan', active: 120, new: 15, churned: 3 },
  { month: 'Feb', active: 135, new: 18, churned: 4 },
  { month: 'Mar', active: 142, new: 12, churned: 5 },
  { month: 'Apr', active: 158, new: 22, churned: 6 },
  { month: 'May', active: 165, new: 14, churned: 7 },
  { month: 'Jun', active: 178, new: 20, churned: 8 },
  { month: 'Jul', active: 190, new: 18, churned: 5 },
  { month: 'Aug', active: 210, new: 25, churned: 6 },
  { month: 'Sep', active: 225, new: 20, churned: 7 },
  { month: 'Oct', active: 240, new: 22, churned: 8 },
  { month: 'Nov', active: 255, new: 24, churned: 6 },
  { month: 'Dec', active: 270, new: 20, churned: 5 },
];

const ALL_USERS = [
  { id: 'USR-001', name: 'Sarah Chen', email: 'sarah@acme.health', org: 'Acme Health', plan: 'Enterprise', role: 'Admin', status: 'active', joined: '2026-01-15', lastLogin: '2026-05-15', mfa: true },
  { id: 'USR-002', name: 'Michael Torres', email: 'michael@bayview.com', org: 'Bayview Medical', plan: 'Pro', role: 'Admin', status: 'active', joined: '2026-02-01', lastLogin: '2026-05-14', mfa: false },
  { id: 'USR-003', name: 'Emma Wilson', email: 'emma@sunrise.org', org: 'Sunrise Clinic', plan: 'Pro', role: 'Contributor', status: 'active', joined: '2026-02-20', lastLogin: '2026-05-13', mfa: true },
  { id: 'USR-004', name: 'James Liu', email: 'james@pinnacle.io', org: 'Pinnacle Systems', plan: 'Enterprise', role: 'Reviewer', status: 'active', joined: '2026-03-05', lastLogin: '2026-05-15', mfa: true },
  { id: 'USR-005', name: 'Olivia Park', email: 'olivia@greenvalley.net', org: 'Green Valley', plan: 'Standard', role: 'Admin', status: 'active', joined: '2026-03-10', lastLogin: '2026-05-12', mfa: false },
  { id: 'USR-006', name: 'David Kim', email: 'david@riverside.care', org: 'Riverside Care', plan: 'Standard', role: 'Admin', status: 'pending', joined: '2026-04-01', lastLogin: '2026-04-01', mfa: false },
  { id: 'USR-007', name: 'Ava Martinez', email: 'ava@peakwellness.com', org: 'Peak Wellness', plan: 'Enterprise', role: 'Viewer', status: 'active', joined: '2026-04-15', lastLogin: '2026-05-10', mfa: true },
  { id: 'USR-008', name: 'Noah Thompson', email: 'noah@meridian.health', org: 'Meridian Health', plan: 'Pro', role: 'SEO', status: 'active', joined: '2026-05-01', lastLogin: '2026-05-15', mfa: false },
  { id: 'USR-009', name: 'Liam Johnson', email: 'liam@horizon.med', org: 'Horizon Medical', plan: 'Enterprise', role: 'Admin', status: 'suspended', joined: '2026-01-20', lastLogin: '2026-04-20', mfa: true },
  { id: 'USR-010', name: 'Sophia Lee', email: 'sophia@cornerstone.org', org: 'Cornerstone', plan: 'Pro', role: 'Contributor', status: 'active', joined: '2026-05-05', lastLogin: '2026-05-14', mfa: true },
];

const ORGANIZATIONS = [
  { id: 'ORG-001', name: 'Acme Health', plan: 'Enterprise', users: 12, mrr: 3500, status: 'active', industry: 'Hospital System', state: 'CA' },
  { id: 'ORG-002', name: 'Bayview Medical', plan: 'Pro', users: 3, mrr: 1500, status: 'active', industry: 'Clinic', state: 'NY' },
  { id: 'ORG-003', name: 'Sunrise Clinic', plan: 'Pro', users: 2, mrr: 1500, status: 'active', industry: 'Clinic', state: 'TX' },
  { id: 'ORG-004', name: 'Pinnacle Systems', plan: 'Enterprise', users: 8, mrr: 3500, status: 'active', industry: 'HealthTech', state: 'WA' },
  { id: 'ORG-005', name: 'Green Valley', plan: 'Standard', users: 1, mrr: 500, status: 'active', industry: 'Rural Health', state: 'CO' },
  { id: 'ORG-006', name: 'Riverside Care', plan: 'Standard', users: 1, mrr: 500, status: 'trial', industry: 'Urgent Care', state: 'FL' },
  { id: 'ORG-007', name: 'Peak Wellness', plan: 'Enterprise', users: 15, mrr: 3500, status: 'active', industry: 'Wellness Center', state: 'CA' },
  { id: 'ORG-008', name: 'Meridian Health', plan: 'Pro', users: 4, mrr: 1500, status: 'past_due', industry: 'Hospital', state: 'IL' },
];

const SUBSCRIPTIONS = [
  { id: 'SUB-001', org: 'Acme Health', plan: 'Enterprise', seats: 12, amount: 3500, status: 'active', startDate: '2026-01-15', renewDate: '2026-06-15', payment: 'card_****4242' },
  { id: 'SUB-002', org: 'Bayview Medical', plan: 'Pro', seats: 3, amount: 1500, status: 'active', startDate: '2026-02-01', renewDate: '2026-07-01', payment: 'card_****1234' },
  { id: 'SUB-003', org: 'Pinnacle Systems', plan: 'Enterprise', seats: 8, amount: 3500, status: 'active', startDate: '2026-03-05', renewDate: '2026-09-05', payment: 'card_****9876' },
  { id: 'SUB-004', org: 'Green Valley', plan: 'Standard', seats: 1, amount: 500, status: 'active', startDate: '2026-03-10', renewDate: '2026-06-10', payment: 'card_****5555' },
  { id: 'SUB-005', org: 'Riverside Care', plan: 'Standard', seats: 1, amount: 500, status: 'trial', startDate: '2026-04-01', renewDate: '2026-07-01', payment: 'N/A' },
  { id: 'SUB-006', org: 'Peak Wellness', plan: 'Enterprise', seats: 15, amount: 3500, status: 'active', startDate: '2026-04-15', renewDate: '2026-10-15', payment: 'card_****7777' },
  { id: 'SUB-007', org: 'Meridian Health', plan: 'Pro', seats: 4, amount: 1500, status: 'past_due', startDate: '2026-01-20', renewDate: '2026-07-20', payment: 'card_****3333' },
];

const INVOICES = [
  { id: 'INV-2026-001', org: 'Acme Health', amount: 3500, date: '2026-05-01', status: 'paid', method: 'Visa ****4242' },
  { id: 'INV-2026-002', org: 'Bayview Medical', amount: 1500, date: '2026-05-01', status: 'paid', method: 'Mastercard ****1234' },
  { id: 'INV-2026-003', org: 'Pinnacle Systems', amount: 3500, date: '2026-05-01', status: 'paid', method: 'Amex ****9876' },
  { id: 'INV-2026-004', org: 'Meridian Health', amount: 1500, date: '2026-05-01', status: 'failed', method: 'Visa ****3333' },
  { id: 'INV-2026-005', org: 'Green Valley', amount: 500, date: '2026-05-01', status: 'paid', method: 'Visa ****5555' },
  { id: 'INV-2026-006', org: 'Riverside Care', amount: 0, date: '2026-05-01', status: 'trial', method: 'N/A' },
  { id: 'INV-2026-007', org: 'Peak Wellness', amount: 3500, date: '2026-05-01', status: 'paid', method: 'Visa ****7777' },
];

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
// CHART COMPONENTS (SVG-based, no external deps)
// ==========================

const SimpleBarChart: React.FC<{ data: any[]; xKey: string; yKey: string; color?: string }> = ({ data, xKey, yKey, color = '#C3ACFF' }) => {
  const max = Math.max(...data.map(d => d[yKey]));
  const w = 600, h = 200, pad = 30;
  const barW = (w - pad * 2) / data.length - 4;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48">
      {data.map((d, i) => {
        const bh = ((d[yKey] / max) * (h - pad * 2));
        return <rect key={i} x={pad + i * (barW + 4)} y={h - pad - bh} width={barW} height={bh} rx={3} fill={color} opacity={0.8} />;
      })}
      {data.map((d, i) => (
        <text key={`l${i}`} x={pad + i * (barW + 4) + barW / 2} y={h - 8} textAnchor="middle" className="text-[10px] fill-neutral-400">{d[xKey]}</text>
      ))}
    </svg>
  );
};

const SimpleLineChart: React.FC<{ data: any[]; keys: string[]; colors?: string[] }> = ({ data, keys, colors = ['#C3ACFF', '#8B5CF6', '#EC4899'] }) => {
  const w = 600, h = 200, pad = 30;
  const max = Math.max(...data.flatMap(d => keys.map(k => d[k])));
  const stepX = (w - pad * 2) / (data.length - 1);
  const toY = (v: number) => h - pad - (v / max) * (h - pad * 2);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48">
      {keys.map((key, ki) => {
        const pts = data.map((d, i) => `${pad + i * stepX},${toY(d[key])}`).join(' ');
        return <polyline key={key} points={pts} fill="none" stroke={colors[ki]} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />;
      })}
      {data.map((d, i) => (
        <text key={i} x={pad + i * stepX} y={h - 8} textAnchor="middle" className="text-[10px] fill-neutral-400">{d.month}</text>
      ))}
    </svg>
  );
};

// ==========================
// METRIC CARD
// ==========================

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, icon: Icon, prefix = '', suffix = '' }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-bold text-neutral-900 mt-1">{prefix}{value}{suffix}</p>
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

// ==========================
// SECTION NAVIGATION
// ==========================

const NAV_ITEMS: { id: SectionKey; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users & Orgs', icon: Users },
  { id: 'teams', label: 'Team', icon: UserPlus },
  { id: 'blog', label: 'Blog', icon: BookOpen },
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
  const defaultSection: SectionKey = superAdmin ? 'overview' : (navAllowedForRole(admin?.role).includes('blog') ? 'blog' : 'teams');
  const [activeSection, setActiveSection] = useState<SectionKey>(defaultSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [ticketFilter, setTicketFilter] = useState('all');

  const unreadNotifications = NOTIFICATIONS.filter(n => !n.read).length;
  const adminInitial = (admin?.display_name?.trim()?.[0] || admin?.email?.[0] || 'A').toUpperCase();
  const roleLabel = admin?.role_label || PLATFORM_ROLE_LABELS[admin?.role || ''] || 'Admin';
  const adminLabel = admin?.display_name
    ? `${admin.display_name} (${roleLabel})`
    : roleLabel;

  useEffect(() => {
    if (!navAllowedForRole(admin?.role).includes(activeSection)) {
      setActiveSection(superAdmin ? 'overview' : (navAllowedForRole(admin?.role).includes('blog') ? 'blog' : 'teams'));
    }
  }, [admin?.role, activeSection, superAdmin]);

  // ==========================
  // SECTION 1: OVERVIEW
  // ==========================
  const OverviewSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="MRR" value="$78,000" change={5.7} icon={DollarSign} prefix="$" />
        <MetricCard title="ARR" value="$936,000" change={6.2} icon={TrendingUp} prefix="$" />
        <MetricCard title="Active Users" value="270" change={5.9} icon={Users} />
        <MetricCard title="Churn Rate" value="2.1%" change={-0.3} icon={UserMinus} suffix="%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Revenue Trend (MRR)</h3>
          <SimpleBarChart data={REVENUE_DATA} xKey="month" yKey="mrr" />
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">User Growth</h3>
          <SimpleLineChart data={USER_GROWTH_DATA} keys={['active', 'new', 'churned']} colors={['#C3ACFF', '#10B981', '#EF4444']} />
        </Card>
      </div>

      {/* System Health */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">System Health</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'API Latency', value: '42ms', status: 'good', icon: Zap },
            { label: 'DB Connections', value: '18/50', status: 'good', icon: HardDrive },
            { label: 'Queue Length', value: '3', status: 'good', icon: Server },
            { label: 'Uptime', value: '99.97%', status: 'good', icon: Wifi },
          ].map(s => (
            <div key={s.label} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
              <div className="flex items-center gap-2 mb-1">
                <s.icon className="w-4 h-4 text-neutral-400" />
                <span className="text-[11px] text-neutral-500">{s.label}</span>
              </div>
              <p className="text-lg font-semibold text-neutral-900">{s.value}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Activity */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {AUDIT_LOGS.slice(0, 6).map(log => (
            <div key={log.id} className="flex items-center gap-3 py-2 border-b border-neutral-50 last:border-0">
              <div className={cn('w-2 h-2 rounded-full flex-shrink-0',
                log.severity === 'critical' ? 'bg-red-500' : log.severity === 'warning' ? 'bg-amber-500' : 'bg-green-500'
              )} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-neutral-700">{log.action}</p>
                <p className="text-[11px] text-neutral-400 truncate">{log.target}</p>
              </div>
              <span className="text-[10px] text-neutral-400 flex-shrink-0">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 2: USERS & ORGS
  // ==========================
  const UsersSection = () => (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: '270', icon: Users },
          { label: 'Active', value: '245', icon: CheckCircle },
          { label: 'Pending', value: '18', icon: Clock },
          { label: 'Suspended', value: '7', icon: XCircle },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2">
              <s.icon className="w-4 h-4 text-neutral-400" />
              <span className="text-xs text-neutral-500">{s.label}</span>
            </div>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input type="text" placeholder="Search users..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-sm border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-lavender/30" />
        </div>
        <select value={userFilter} onChange={e => setUserFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-lavender/30">
          <option value="all">All Plans</option>
          <option value="standard">Standard</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </select>
      </div>

      {/* Users Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['User', 'Organization', 'Plan', 'Role', 'Status', 'MFA', 'Last Login', 'Actions'].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-[11px] font-medium text-neutral-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALL_USERS.filter(u => {
                if (searchQuery && !u.name.toLowerCase().includes(searchQuery.toLowerCase()) && !u.email.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                if (userFilter !== 'all' && u.plan.toLowerCase() !== userFilter) return false;
                return true;
              }).map(user => (
                <tr key={user.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-lavender to-softblue flex items-center justify-center">
                        <span className="text-[10px] font-bold text-neutral-900">{user.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-neutral-900">{user.name}</p>
                        <p className="text-[10px] text-neutral-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-neutral-600">{user.org}</td>
                  <td className="py-3 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      user.plan === 'Enterprise' ? 'bg-amber-50 text-amber-700' :
                      user.plan === 'Pro' ? 'bg-blue-50 text-blue-700' :
                      'bg-neutral-100 text-neutral-600'
                    )}>{user.plan}</span>
                  </td>
                  <td className="py-3 px-4 text-xs text-neutral-600">{user.role}</td>
                  <td className="py-3 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      user.status === 'active' ? 'bg-green-50 text-green-700' :
                      user.status === 'pending' ? 'bg-amber-50 text-amber-700' :
                      'bg-red-50 text-red-700'
                    )}>{user.status}</span>
                  </td>
                  <td className="py-3 px-4">
                    {user.mfa ? <Lock className="w-3.5 h-3.5 text-green-500" /> : <Unlock className="w-3.5 h-3.5 text-neutral-300" />}
                  </td>
                  <td className="py-3 px-4 text-[11px] text-neutral-400">{user.lastLogin}</td>
                  <td className="py-3 px-4">
                    <button className="text-[10px] text-lavender-600 hover:text-lavender-800 font-medium">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Organizations */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Organizations</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['Org', 'Plan', 'Users', 'MRR', 'Status', 'Industry'].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-[11px] font-medium text-neutral-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ORGANIZATIONS.map(org => (
                <tr key={org.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-2 px-3 text-xs font-medium text-neutral-900">{org.name}</td>
                  <td className="py-2 px-3">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      org.plan === 'Enterprise' ? 'bg-amber-50 text-amber-700' :
                      org.plan === 'Pro' ? 'bg-blue-50 text-blue-700' :
                      'bg-neutral-100 text-neutral-600'
                    )}>{org.plan}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-neutral-600">{org.users}</td>
                  <td className="py-2 px-3 text-xs font-medium text-neutral-900">${org.mrr.toLocaleString()}</td>
                  <td className="py-2 px-3">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      org.status === 'active' ? 'bg-green-50 text-green-700' :
                      org.status === 'trial' ? 'bg-blue-50 text-blue-700' :
                      'bg-red-50 text-red-700'
                    )}>{org.status}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-neutral-500">{org.industry}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 3: BILLING
  // ==========================
  const BillingSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total MRR', value: '$78,000', change: '+5.7%', icon: DollarSign },
          { label: 'Paid Subs', value: '6', icon: CreditCard },
          { label: 'Trials', value: '1', icon: Clock },
          { label: 'Past Due', value: '1', change: 'Meridian', icon: AlertTriangle },
        ].map(s => (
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
          <span className="text-[11px] text-neutral-400">7 total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['ID', 'Organization', 'Plan', 'Seats', 'Amount', 'Status', 'Renewal', 'Payment'].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBSCRIPTIONS.map(sub => (
                <tr key={sub.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{sub.id}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">{sub.org}</td>
                  <td className="py-2.5 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      sub.plan === 'Enterprise' ? 'bg-amber-50 text-amber-700' :
                      sub.plan === 'Pro' ? 'bg-blue-50 text-blue-700' :
                      'bg-neutral-100 text-neutral-600'
                    )}>{sub.plan}</span>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-neutral-600">{sub.seats}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">${sub.amount.toLocaleString()}</td>
                  <td className="py-2.5 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      sub.status === 'active' ? 'bg-green-50 text-green-700' :
                      sub.status === 'trial' ? 'bg-blue-50 text-blue-700' :
                      'bg-red-50 text-red-700'
                    )}>{sub.status}</span>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-neutral-500">{sub.renewDate}</td>
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{sub.payment}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900">Recent Invoices</h3>
          <button className="text-[11px] text-lavender-600 hover:text-lavender-800 font-medium">View All</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['Invoice', 'Organization', 'Amount', 'Date', 'Status', 'Method'].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INVOICES.map(inv => (
                <tr key={inv.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/50">
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{inv.id}</td>
                  <td className="py-2.5 px-4 text-xs text-neutral-700">{inv.org}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-neutral-900">${inv.amount.toLocaleString()}</td>
                  <td className="py-2.5 px-4 text-xs text-neutral-500">{inv.date}</td>
                  <td className="py-2.5 px-4">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                      inv.status === 'paid' ? 'bg-green-50 text-green-700' :
                      inv.status === 'failed' ? 'bg-red-50 text-red-700' :
                      'bg-blue-50 text-blue-700'
                    )}>{inv.status}</span>
                  </td>
                  <td className="py-2.5 px-4 text-[11px] text-neutral-400">{inv.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  // ==========================
  // SECTION 4: ANALYTICS
  // ==========================
  const AnalyticsSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'DAU', value: '189', change: '+12%', icon: Activity },
          { label: 'MAU', value: '270', change: '+5.9%', icon: Users },
          { label: 'Sign-up → Paid', value: '34%', change: '+2.1%', icon: TrendingUp },
          { label: 'Retention (30d)', value: '92%', change: '+1.4%', icon: CheckCircle },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="text-xl font-bold text-neutral-900 mt-1">{s.value}</p>
            <p className="text-[10px] text-green-600">{s.change}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Daily Active Users</h3>
          <SimpleLineChart data={USER_GROWTH_DATA} keys={['active']} colors={['#C3ACFF']} />
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Sign-up to Paid Conversion Funnel</h3>
          <div className="space-y-3 pt-4">
            {[
              { stage: 'Website Visitors', count: 12400, pct: 100 },
              { stage: 'Sign-ups', count: 1860, pct: 15 },
              { stage: 'Trial Started', count: 620, pct: 5 },
              { stage: 'Trial Completed', count: 310, pct: 2.5 },
              { stage: 'Paid Subscription', count: 186, pct: 1.5 },
            ].map(f => (
              <div key={f.stage}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-600">{f.stage}</span>
                  <span className="text-neutral-900 font-medium">{f.count.toLocaleString()} ({f.pct}%)</span>
                </div>
                <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <div className="h-full bg-lavender-400 rounded-full" style={{ width: `${f.pct * 3}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-neutral-900 mb-4">Feature Usage (Last 30 Days)</h3>
        <div className="space-y-3">
          {[
            { name: 'AI Compliance Q&A', usage: 3842, max: 4000 },
            { name: 'Task Management', usage: 2156, max: 4000 },
            { name: 'Document Upload', usage: 1287, max: 4000 },
            { name: 'Scoring Engine', usage: 943, max: 4000 },
            { name: 'Calendar / Reminders', usage: 1876, max: 4000 },
            { name: 'Blog Posts', usage: 234, max: 4000 },
          ].map(f => (
            <div key={f.name}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-neutral-600">{f.name}</span>
                <span className="text-neutral-500">{f.usage.toLocaleString()} uses</span>
              </div>
              <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-400 rounded-full" style={{ width: `${(f.usage / f.max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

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
      case 'overview': return <OverviewSection />;
      case 'users': return <UsersSection />;
      case 'teams': return <TeamsSection />;
      case 'blog': return <BlogSection />;
      case 'billing': return <BillingSection />;
      case 'analytics': return <AnalyticsSection />;
      case 'features': return <FeaturesSection />;
      case 'notifications': return <NotificationsSection />;
      case 'security': return <SecuritySection />;
      case 'integrations': return <IntegrationsSection />;
      case 'support': return <SupportSection />;
      case 'settings': return <SettingsSection />;
      default: return <OverviewSection />;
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

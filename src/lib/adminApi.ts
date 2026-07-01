import { env } from '@/lib/env';

const TOKEN_KEY = 'requi_platform_admin_token';

export interface PlatformAdminProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  role_label?: string;
  display_name: string;
  is_super_admin?: boolean;
}

export interface PlatformTeamMember extends PlatformAdminProfile {
  role_description?: string;
  is_active: boolean;
  created_at?: string | null;
  last_login?: string | null;
  invited_by_name?: string | null;
}

export interface TeamInviteResult extends PlatformTeamMember {
  temporary_password?: string | null;
  message?: string;
}

export type PlatformBlogCategory = 'blog' | 'guides' | 'resources';
export type PlatformBlogStatus = 'draft' | 'published' | 'scheduled' | 'archived';

export interface PlatformBlogAuthor {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface PlatformBlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url?: string | null;
  category: PlatformBlogCategory;
  status: PlatformBlogStatus;
  tags: string[];
  meta_title?: string | null;
  meta_description?: string | null;
  published_at?: string | null;
  scheduled_for?: string | null;
  read_time_minutes?: number | null;
  view_count?: number | null;
  created_at: string;
  updated_at: string;
  author: PlatformBlogAuthor | null;
}

class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function formatDetail(detail: unknown, fallback: string): string {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => (item && typeof item === 'object' && 'msg' in item ? String((item as { msg: string }).msg) : String(item)))
      .join('. ');
  }
  return fallback;
}

export function getPlatformAdminToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setPlatformAdminToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearPlatformAdminToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function adminFetch(path: string, options: RequestInit = {}): Promise<any> {
  const token = getPlatformAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const response = await fetch(`${env.apiV1Base}${path}`, { ...options, headers });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new AdminApiError(
      formatDetail(errorData.detail, `HTTP ${response.status}`),
      response.status,
    );
  }
  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return response.json();
  }
  return null;
}

export async function platformAdminLogin(email: string, password: string): Promise<PlatformAdminProfile> {
  const data = await adminFetch('/platform-admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  setPlatformAdminToken(data.access_token);
  return data.admin as PlatformAdminProfile;
}

export async function fetchPlatformAdminMe(): Promise<PlatformAdminProfile> {
  const data = await adminFetch('/platform-admin/auth/me');
  return data.admin as PlatformAdminProfile;
}

export async function fetchPlatformTeam(): Promise<{ members: PlatformTeamMember[]; total: number }> {
  return adminFetch('/platform-admin/team');
}

export async function invitePlatformTeamMember(payload: {
  email: string;
  first_name: string;
  last_name?: string;
  role: string;
  password?: string;
}): Promise<TeamInviteResult> {
  return adminFetch('/platform-admin/team/invite', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deactivatePlatformTeamMember(memberId: string): Promise<void> {
  await adminFetch(`/platform-admin/team/${memberId}/deactivate`, { method: 'POST' });
}

export async function updatePlatformTeamMember(
  memberId: string,
  payload: { role?: string; is_active?: boolean; first_name?: string; last_name?: string },
): Promise<{ member: PlatformTeamMember }> {
  return adminFetch(`/platform-admin/team/${memberId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchPlatformBlogPosts(params?: {
  category?: PlatformBlogCategory;
  status?: PlatformBlogStatus;
  q?: string;
}): Promise<{ posts: PlatformBlogPost[]; capabilities: { can_publish: boolean; can_edit_any: boolean } }> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.status) qs.set('status', params.status);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminFetch(`/platform-admin/blog${suffix}`);
}

export async function createPlatformBlogPost(payload: {
  title: string;
  excerpt: string;
  content: string;
  category: PlatformBlogCategory;
  tags: string[];
  cover_image_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
}): Promise<{ post: PlatformBlogPost }> {
  return adminFetch('/platform-admin/blog', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updatePlatformBlogPost(
  id: string,
  payload: Partial<{
    title: string;
    excerpt: string;
    content: string;
    category: PlatformBlogCategory;
    tags: string[];
    cover_image_url?: string | null;
    meta_title?: string | null;
    meta_description?: string | null;
  }>,
): Promise<{ success: true }> {
  return adminFetch(`/platform-admin/blog/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function publishPlatformBlogPost(id: string, scheduled_for?: string | null): Promise<{ success: true }> {
  return adminFetch(`/platform-admin/blog/${id}/publish`, {
    method: 'POST',
    body: JSON.stringify({ scheduled_for: scheduled_for ? new Date(scheduled_for).toISOString() : null }),
  });
}

export async function unpublishPlatformBlogPost(id: string): Promise<{ success: true }> {
  return adminFetch(`/platform-admin/blog/${id}/unpublish`, { method: 'POST' });
}

export async function deletePlatformBlogPost(id: string): Promise<{ success: true }> {
  return adminFetch(`/platform-admin/blog/${id}`, { method: 'DELETE' });
}

export interface PlatformCustomerUser {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  org: string;
  organization_id: string;
  plan: string | null;
  plan_key: string | null;
  role: string;
  status: 'active' | 'pending' | 'suspended';
  joined: string | null;
  last_login: string | null;
  mfa: boolean;
}

export interface PlatformCustomerOrg {
  id: string;
  name: string;
  plan: string | null;
  plan_key: string | null;
  users: number;
  mrr: number;
  status: string;
  industry: string;
  state?: string;
  created_at?: string | null;
}

export interface PlatformCustomerStats {
  total_users: number;
  active: number;
  pending: number;
  suspended: number;
  total_organizations: number;
}

export async function fetchPlatformCustomers(params?: {
  q?: string;
  plan?: string;
}): Promise<{
  stats: PlatformCustomerStats;
  users: PlatformCustomerUser[];
  organizations: PlatformCustomerOrg[];
}> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set('q', params.q);
  if (params?.plan && params.plan !== 'all') qs.set('plan', params.plan);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminFetch(`/platform-admin/customers/users-and-orgs${suffix}`);
}

export interface PlatformOverviewKpis {
  mrr: number;
  mrr_change_pct: number;
  arr: number;
  arr_change_pct: number;
  active_users: number;
  active_users_change_pct: number;
  churn_rate_pct: number;
  churn_rate_change_pct: number;
}

export interface PlatformRevenueTrendPoint {
  month: string;
  mrr: number;
  arr: number;
}

export interface PlatformUserGrowthPoint {
  month: string;
  active: number;
  new: number;
  churned: number;
}

export interface PlatformSystemHealthItem {
  label: string;
  value: string;
  status: 'good' | 'warning' | 'critical';
}

export interface PlatformActivityItem {
  id: string;
  user: string;
  action: string;
  target: string;
  timestamp: string | null;
  ip: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface PlatformOverviewData {
  kpis: PlatformOverviewKpis;
  revenue_trend: PlatformRevenueTrendPoint[];
  user_growth: PlatformUserGrowthPoint[];
  system_health: PlatformSystemHealthItem[];
  recent_activity: PlatformActivityItem[];
}

export interface PlatformBillingSummary {
  total_mrr: number;
  total_mrr_cents: number;
  arr: number;
  paid_subscriptions: number;
  trial_subscriptions: number;
  past_due_subscriptions: number;
  past_due_org: string | null;
  total_organizations: number;
}

export interface PlatformBillingSubscription {
  id: string;
  org: string;
  plan: string;
  seats: number;
  amount: number;
  status: string;
  start_date: string | null;
  renew_date: string | null;
  payment: string;
}

export interface PlatformBillingInvoice {
  id: string;
  org: string;
  amount: number;
  date: string | null;
  status: string;
  method: string;
}

export interface PlatformBillingData {
  summary: PlatformBillingSummary;
  subscriptions: PlatformBillingSubscription[];
  invoices: PlatformBillingInvoice[];
}

export async function fetchPlatformOverview(): Promise<PlatformOverviewData> {
  return adminFetch('/platform-admin/overview');
}

export async function fetchPlatformBilling(): Promise<PlatformBillingData> {
  return adminFetch('/platform-admin/billing');
}

export interface PlatformAnalyticsKpis {
  dau: number;
  dau_change_pct: number;
  mau: number;
  mau_change_pct: number;
  signup_to_paid_pct: number;
  signup_to_paid_change_pct: number;
  retention_30d_pct: number;
  retention_30d_change_pct: number;
}

export interface PlatformDailyActivePoint {
  day: string;
  date: string;
  active: number;
}

export interface PlatformFunnelStage {
  stage: string;
  count: number;
  pct: number;
}

export interface PlatformFeatureUsageItem {
  key: string;
  name: string;
  usage: number;
  max: number;
}

export interface PlatformAnalyticsData {
  kpis: PlatformAnalyticsKpis;
  daily_active_users: PlatformDailyActivePoint[];
  conversion_funnel: PlatformFunnelStage[];
  feature_usage: PlatformFeatureUsageItem[];
}

export async function fetchPlatformAnalytics(): Promise<PlatformAnalyticsData> {
  return adminFetch('/platform-admin/analytics');
}

export interface PlatformPromotion {
  id: string;
  code: string;
  active: boolean;
  coupon_id?: string | null;
  discount_label: string;
  duration?: string | null;
  duration_in_months?: number | null;
  max_redemptions?: number | null;
  times_redeemed: number;
  expires_at?: string | null;
  created_at?: string | null;
  plan_types?: string;
}

export async function fetchPlatformPromotions(): Promise<{
  promotions: PlatformPromotion[];
  total: number;
}> {
  return adminFetch('/platform-admin/promotions');
}

export async function createPlatformPromotion(payload: {
  code: string;
  discount_type: 'percent' | 'amount';
  discount_value: number;
  duration?: 'once' | 'repeating' | 'forever';
  duration_in_months?: number;
  max_redemptions?: number;
  expires_at?: string;
  plan_types?: string[];
}): Promise<{ promotion: PlatformPromotion; message: string }> {
  return adminFetch('/platform-admin/promotions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deactivatePlatformPromotion(
  promotionId: string,
): Promise<{ promotion: PlatformPromotion; message: string }> {
  return adminFetch(`/platform-admin/promotions/${encodeURIComponent(promotionId)}`, {
    method: 'DELETE',
  });
}

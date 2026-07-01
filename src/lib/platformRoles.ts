export const PLATFORM_ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  sales: 'Sales',
  blog_writer: 'Blog Writer',
  blog_editor: 'Blog Editor / Publisher',
  blog_admin: 'Blog Admin',
};

export const INVITEABLE_ROLES = [
  {
    id: 'sales',
    label: 'Sales',
    description: 'Create and manage Stripe promotion codes for customer signup offers.',
  },
  {
    id: 'blog_writer',
    label: 'Blog Writer',
    description: 'Create drafts, edit own drafts, upload media. Cannot publish.',
  },
  {
    id: 'blog_editor',
    label: 'Blog Editor / Publisher',
    description: 'Edit all posts, review, publish/unpublish, schedule, SEO metadata.',
  },
  {
    id: 'blog_admin',
    label: 'Blog Admin',
    description: 'Full blog module, categories, tags, and contributor management.',
  },
] as const;

export function isSuperAdmin(role: string | undefined): boolean {
  return role === 'super_admin';
}

export function isSalesRole(role: string | undefined): boolean {
  return role === 'sales';
}

export function canManagePromotions(role: string | undefined): boolean {
  return role === 'super_admin' || role === 'sales';
}

/** Nav sections visible per role. */
export function navAllowedForRole(role: string | undefined): string[] {
  if (isSuperAdmin(role)) {
    return [
      'overview',
      'users',
      'teams',
      'blog',
      'promotions',
      'billing',
      'analytics',
      'features',
      'notifications',
      'security',
      'integrations',
      'support',
      'settings',
    ];
  }
  if (isSalesRole(role)) {
    return ['promotions'];
  }
  if (role === 'blog_writer' || role === 'blog_editor' || role === 'blog_admin') {
    return ['teams', 'blog'];
  }
  return ['teams'];
}

export function defaultSectionForRole(role: string | undefined): string {
  if (isSuperAdmin(role)) return 'overview';
  if (isSalesRole(role)) return 'promotions';
  if (role === 'blog_writer' || role === 'blog_editor' || role === 'blog_admin') return 'blog';
  return 'teams';
}

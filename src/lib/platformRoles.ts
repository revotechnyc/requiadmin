export const PLATFORM_ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  blog_writer: 'Blog Writer',
  blog_editor: 'Blog Editor / Publisher',
  blog_admin: 'Blog Admin',
};

export const INVITEABLE_ROLES = [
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

/** Nav sections visible per role (blog tab will be added later). */
export function navAllowedForRole(role: string | undefined): string[] {
  if (isSuperAdmin(role)) {
    return [
      'overview',
      'users',
      'teams',
      'blog',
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
  // Blog roles: only teams + blog module
  if (role === 'blog_writer' || role === 'blog_editor' || role === 'blog_admin') {
    return ['teams', 'blog'];
  }
  return ['teams'];
}

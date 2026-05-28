import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Edit3,
  Eye,
  FileText,
  LayoutGrid,
  Loader2,
  Plus,
  Save,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import {
  createPlatformBlogPost,
  deletePlatformBlogPost,
  fetchPlatformBlogPosts,
  publishPlatformBlogPost,
  unpublishPlatformBlogPost,
  updatePlatformBlogPost,
  type PlatformBlogCategory,
  type PlatformBlogPost,
  type PlatformBlogStatus,
} from '@/lib/adminApi';

type ViewMode = 'list' | 'detail' | 'editor';

const CATEGORIES: { id: PlatformBlogCategory; label: string; icon: typeof BookOpen }[] = [
  { id: 'blog', label: 'Blogs', icon: BookOpen },
  { id: 'guides', label: 'Guides', icon: FileText },
  { id: 'resources', label: 'Resources', icon: LayoutGrid },
];

function roleCanPublish(role: string | undefined): boolean {
  return role === 'super_admin' || role === 'blog_admin' || role === 'blog_editor';
}

function roleCanDelete(role: string | undefined): boolean {
  return role === 'super_admin' || role === 'blog_admin';
}

export const PlatformBlogSection: React.FC = () => {
  const { admin } = useAdminAuth();
  const canPublish = roleCanPublish(admin?.role);
  const canDelete = roleCanDelete(admin?.role);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [posts, setPosts] = useState<PlatformBlogPost[]>([]);

  const [view, setView] = useState<ViewMode>('list');
  const [selected, setSelected] = useState<PlatformBlogPost | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<PlatformBlogCategory>('blog');
  const [statusFilter, setStatusFilter] = useState<'all' | PlatformBlogStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editor, setEditor] = useState<Partial<PlatformBlogPost>>({
    title: '',
    excerpt: '',
    content: '',
    tags: [],
    category: 'blog',
    status: 'draft',
    cover_image_url: '',
    meta_title: '',
    meta_description: '',
    scheduled_for: null,
  });
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPlatformBlogPosts({
        category: categoryFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        q: searchQuery || undefined,
      });
      setPosts(res.posts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, searchQuery]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const byCat: Record<PlatformBlogCategory, number> = { blog: 0, guides: 0, resources: 0 };
    for (const p of posts) byCat[p.category] += 1;
    return byCat;
  }, [posts]);

  const handleCreate = () => {
    setSelected(null);
    setEditor({
      title: '',
      excerpt: '',
      content: '',
      tags: [],
      category: categoryFilter,
      status: 'draft',
      cover_image_url: '',
      meta_title: '',
      meta_description: '',
      scheduled_for: null,
    });
    setView('editor');
  };

  const handleEdit = (post: PlatformBlogPost) => {
    setSelected(post);
    setEditor({
      ...post,
      tags: post.tags || [],
      scheduled_for: post.scheduled_for || null,
      cover_image_url: post.cover_image_url || '',
      meta_title: post.meta_title || '',
      meta_description: post.meta_description || '',
    });
    setView('editor');
  };

  const handleSave = async (nextStatus?: PlatformBlogStatus) => {
    if (!editor.title?.trim() || !editor.excerpt?.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (selected) {
        await updatePlatformBlogPost(selected.id, {
          title: editor.title,
          excerpt: editor.excerpt,
          content: editor.content || '',
          category: editor.category as PlatformBlogCategory,
          tags: (editor.tags as string[]) || [],
          cover_image_url: (editor.cover_image_url as string) || null,
          meta_title: (editor.meta_title as string) || null,
          meta_description: (editor.meta_description as string) || null,
        });
        if (nextStatus === 'published' || nextStatus === 'scheduled') {
          if (!canPublish) throw new Error('Publish permission required');
          await publishPlatformBlogPost(selected.id, (editor.scheduled_for as string | null) || null);
        }
      } else {
        const created = await createPlatformBlogPost({
          title: editor.title!,
          excerpt: editor.excerpt!,
          content: editor.content || '',
          category: (editor.category as PlatformBlogCategory) || 'blog',
          tags: (editor.tags as string[]) || [],
          cover_image_url: (editor.cover_image_url as string) || null,
          meta_title: (editor.meta_title as string) || null,
          meta_description: (editor.meta_description as string) || null,
        });
        const id = created.post.id;
        if (nextStatus === 'published' || nextStatus === 'scheduled') {
          if (!canPublish) throw new Error('Publish permission required');
          await publishPlatformBlogPost(id, (editor.scheduled_for as string | null) || null);
        }
      }
      await load();
      setView('list');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleUnpublish = async (post: PlatformBlogPost) => {
    if (!canPublish) return;
    if (!window.confirm('Move this post back to Draft?')) return;
    try {
      await unpublishPlatformBlogPost(post.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unpublish failed');
    }
  };

  const handleDelete = async (post: PlatformBlogPost) => {
    if (!canDelete) return;
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await deletePlatformBlogPost(post.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const addTag = () => {
    const next = tagInput.trim();
    if (!next) return;
    setEditor((prev) => {
      const tags = Array.isArray(prev.tags) ? [...prev.tags] : [];
      if (!tags.includes(next)) tags.push(next);
      return { ...prev, tags };
    });
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    setEditor((prev) => ({ ...prev, tags: (prev.tags as string[]).filter((t) => t !== tag) }));
  };

  const statusBadge = (status: PlatformBlogStatus) => {
    if (status === 'published') return 'bg-green-50 text-green-700';
    if (status === 'scheduled') return 'bg-blue-50 text-blue-700';
    if (status === 'archived') return 'bg-neutral-100 text-neutral-600';
    return 'bg-amber-50 text-amber-700';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h3 className="text-2xl font-semibold text-neutral-900">Blog</h3>
        <p className="text-sm text-neutral-500">Compliance insights, guides, and industry resources</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all',
                active ? 'bg-lavender-50 border-lavender-200 text-lavender-700' : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50',
              )}
            >
              <Icon className={cn('w-4 h-4', active ? 'text-lavender-600' : 'text-neutral-400')} />
              {cat.label}
              <span className={cn('text-xs', active ? 'text-lavender-400' : 'text-neutral-400')}>{counts[cat.id]}</span>
            </button>
          );
        })}

        <div className="flex-1" />

        <button
          type="button"
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-lavender to-lavender-500 text-sm font-medium text-neutral-900 hover:shadow-md"
        >
          <Plus className="w-4 h-4" />
          New post
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search posts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-sm border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-lavender/30"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-4 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-lavender/30"
        >
          <option value="all">All status</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Views */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-lavender-500" />
        </div>
      ) : view === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {posts.length === 0 ? (
            <Card className="p-10 text-center lg:col-span-2">
              <p className="text-neutral-500">No posts found in this category</p>
            </Card>
          ) : (
            posts.map((post) => (
              <Card key={post.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium', statusBadge(post.status))}>
                        {post.status}
                      </span>
                      {post.scheduled_for && post.status === 'scheduled' && (
                        <span className="text-[10px] text-neutral-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(post.scheduled_for).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-neutral-900 truncate">{post.title}</h4>
                    <p className="mt-1 text-xs text-neutral-500 line-clamp-2">{post.excerpt}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-neutral-400">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.read_time_minutes ?? 5} min</span>
                      <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {post.view_count ?? 0}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => { setSelected(post); setView('detail'); }}
                      className="text-[11px] text-lavender-600 hover:text-lavender-800 font-medium"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(post)}
                      className="text-[11px] text-neutral-600 hover:text-neutral-900 font-medium"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : view === 'detail' && selected ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => { setView('list'); setSelected(null); }}
            className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <Card className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-xl font-semibold text-neutral-900">{selected.title}</h4>
                <p className="text-sm text-neutral-500 mt-2">{selected.excerpt}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selected.tags?.map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 text-[10px] font-medium">{t}</span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canPublish && (selected.status === 'published' || selected.status === 'scheduled') && (
                  <button
                    type="button"
                    onClick={() => void handleUnpublish(selected)}
                    className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm"
                  >
                    Unpublish
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleEdit(selected)}
                  className="px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm"
                >
                  Edit
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(selected)}
                    className="px-3 py-2 rounded-xl bg-red-50 text-red-700 border border-red-100 text-sm"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
            <div className="divider my-6" />
            <div className="blog-content" dangerouslySetInnerHTML={{ __html: selected.content || '' }} />
          </Card>
        </div>
      ) : (
        // editor
        <Card className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
            <button
              type="button"
              onClick={() => setView('list')}
              className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Cancel
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              <select
                value={editor.category as PlatformBlogCategory}
                onChange={(e) => setEditor((p) => ({ ...p, category: e.target.value as PlatformBlogCategory }))}
                className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm"
              >
                <option value="blog">Blogs</option>
                <option value="guides">Guides</option>
                <option value="resources">Resources</option>
              </select>
              <select
                value={(selected?.status || 'draft') as PlatformBlogStatus}
                disabled
                className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-neutral-200 text-sm"
              >
                <Save className="w-4 h-4" />
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleSave(editor.scheduled_for ? 'scheduled' : 'published')}
                disabled={saving || !canPublish}
                title={!canPublish ? 'Writer cannot publish' : undefined}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium',
                  canPublish ? 'bg-neutral-900 text-white' : 'bg-neutral-200 text-neutral-500 cursor-not-allowed',
                )}
              >
                <Edit3 className="w-4 h-4" />
                Publish
              </button>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Title</label>
              <input
                value={editor.title || ''}
                onChange={(e) => setEditor((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm"
                placeholder="Enter post title..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Cover image URL</label>
              <input
                value={(editor.cover_image_url as string) || ''}
                onChange={(e) => setEditor((p) => ({ ...p, cover_image_url: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm"
                placeholder="https://..."
              />
              <p className="text-[11px] text-neutral-400 mt-1">Upload will be added later; for now use a public URL.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Excerpt</label>
              <textarea
                value={editor.excerpt || ''}
                onChange={(e) => setEditor((p) => ({ ...p, excerpt: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm min-h-[96px]"
                placeholder="Brief summary..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Content (HTML supported)</label>
              <textarea
                value={editor.content || ''}
                onChange={(e) => setEditor((p) => ({ ...p, content: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm min-h-[320px] font-mono"
                placeholder="<h2>Heading</h2><p>Paragraph...</p>"
              />
              <p className="text-[11px] text-neutral-400 mt-1">Supports basic HTML (h2, p, ul, ol, table).</p>
            </div>

            {canPublish && (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Schedule (optional)</label>
                <input
                  type="datetime-local"
                  value={editor.scheduled_for ? String(editor.scheduled_for).slice(0, 16) : ''}
                  onChange={(e) => setEditor((p) => ({ ...p, scheduled_for: e.target.value || null }))}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm"
                />
                <p className="text-[11px] text-neutral-400 mt-1">If set in the future, status becomes Scheduled.</p>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">SEO meta title</label>
                <input
                  value={(editor.meta_title as string) || ''}
                  onChange={(e) => setEditor((p) => ({ ...p, meta_title: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">SEO meta description</label>
                <input
                  value={(editor.meta_description as string) || ''}
                  onChange={(e) => setEditor((p) => ({ ...p, meta_description: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Tags</label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm"
                    placeholder="Add a tag and press Enter..."
                  />
                </div>
                <button
                  type="button"
                  onClick={addTag}
                  className="px-4 py-2.5 rounded-xl bg-white border border-neutral-200 text-sm"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {(editor.tags as string[])?.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-neutral-100 text-neutral-700 text-[11px]">
                    {t}
                    <button type="button" onClick={() => removeTag(t)} className="hover:text-red-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};


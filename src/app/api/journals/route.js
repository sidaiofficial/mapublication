import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { sanitizeJournal } from '@/lib/server/security';
import { getOptionalUser, handleApiError } from '@/lib/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const user = await getOptionalUser(req);
    const sp = req.nextUrl.searchParams;
    const q = sp.get('q') || '';
    const category = sp.get('category') || '';
    const featured = sp.get('featured') || '';
    const year = sp.get('year') || '';
    const sort = sp.get('sort') || 'newest';
    const maxPrice = sp.get('maxPrice') || '';

    const [categories, journals] = await Promise.all([
      db.listCategories(),
      db.listJournals({ includeUnpublished: false }),
    ]);

    const catById = new Map(categories.map((c) => [c.id, c]));
    const catBySlug = new Map(categories.map((c) => [c.slug, c]));

    let filtered = journals;
    if (category) {
      const cat = catBySlug.get(category) || catById.get(category);
      filtered = cat ? filtered.filter((j) => j.category_id === cat.id) : [];
    }
    if (featured === 'true') filtered = filtered.filter((j) => j.is_featured);
    if (year) filtered = filtered.filter((j) => String(j.publication_year) === String(year));
    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      filtered = filtered.filter((j) => Number(j.price_inr) <= Number(maxPrice));
    }
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      filtered = filtered.filter((j) =>
        [j.title, j.subtitle, j.issn, j.description, j.volume, j.issue, j.language]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      );
    }

    switch (sort) {
      case 'price_asc':
        filtered.sort((a, b) => Number(a.price_inr) - Number(b.price_inr));
        break;
      case 'price_desc':
        filtered.sort((a, b) => Number(b.price_inr) - Number(a.price_inr));
        break;
      case 'popular':
        filtered.sort((a, b) => Number(b.views_count || 0) - Number(a.views_count || 0));
        break;
      case 'title':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        filtered.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
        break;
    }

    let accessSet = new Set();
    let hasActiveSub = false;
    const isAdmin = user?.role === 'admin';
    if (user && !isAdmin) {
      const [grants, sub] = await Promise.all([
        db.listAccessByUser(user.id),
        db.getActiveSubscription(user.id),
      ]);
      const now = Date.now();
      accessSet = new Set(
        grants
          .filter((g) => !g.expires_at || new Date(g.expires_at).getTime() > now)
          .map((g) => g.journal_id)
      );
      hasActiveSub = Boolean(sub);
    }

    const items = filtered.map((j) => {
      const hasAccess = isAdmin || hasActiveSub || accessSet.has(j.id);
      const source = isAdmin
        ? 'admin'
        : accessSet.has(j.id)
        ? 'purchase'
        : hasActiveSub
        ? 'subscription'
        : null;
      return {
        ...sanitizeJournal(j, { includeAccess: true, hasAccess, accessSource: source }),
        category: catById.get(j.category_id) || null,
      };
    });

    const years = [...new Set(journals.map((j) => j.publication_year))].sort((a, b) => b - a);
    return NextResponse.json({ journals: items, years });
  } catch (err) {
    return handleApiError(err);
  }
}

// Clearly labelled sample catalog migrated from the original static HTML prototype.
// In future phases these can be moved into Supabase tables alongside journals.

export const BOOK_COLORS = [
  '#14327a',
  '#7a1d3a',
  '#0f5a4a',
  '#5a3a0f',
  '#3a1d7a',
  '#1d5a7a',
  '#7a4a1d',
  '#2a2a5a',
];

export const BOOK_CATEGORIES = [
  { slug: 'education', name: 'Education', description: 'Curriculum frameworks, pedagogy, and academic foundations.' },
  { slug: 'research', name: 'Research', description: 'Methodologies, scholarly references, and empirical studies.' },
  { slug: 'literature', name: 'Literature', description: 'Hindi and English literary criticism, essays, and prose.' },
  { slug: 'reference', name: 'Reference', description: 'Handbooks, indexing guides, and institutional desk references.' },
  { slug: 'resource-material', name: 'Resource material', description: 'Study guides, workbooks, and teaching resource collections.' },
];

export const SAMPLE_AUTHORS = [
  {
    id: 1,
    slug: 'sample-author-1',
    name: 'Sample Author 1',
    role: 'Education & Academic Contributor',
    bio: 'Placeholder author profile migrated from the original Maa Akshara static website. Replace with verified author biography, affiliation, and published works.',
    initials: 'A1',
  },
  {
    id: 2,
    slug: 'sample-author-2',
    name: 'Sample Author 2',
    role: 'Library & Research Contributor',
    bio: 'Placeholder author profile migrated from the original Maa Akshara static website. Replace with verified author biography, affiliation, and published works.',
    initials: 'A2',
  },
  {
    id: 3,
    slug: 'sample-author-3',
    name: 'Sample Author 3',
    role: 'Literature & Humanities Contributor',
    bio: 'Placeholder author profile migrated from the original Maa Akshara static website. Replace with verified author biography, affiliation, and published works.',
    initials: 'A3',
  },
  {
    id: 4,
    slug: 'sample-author-4',
    name: 'Sample Author 4',
    role: 'Reference & Resource Contributor',
    bio: 'Placeholder author profile migrated from the original Maa Akshara static website. Replace with verified author biography, affiliation, and published works.',
    initials: 'A4',
  },
];

export const SAMPLE_BOOKS = Array.from({ length: 12 }, (_, i) => {
  const id = i + 1;
  const authorId = (i % 4) + 1;
  const cat = BOOK_CATEGORIES[i % BOOK_CATEGORIES.length];
  const mrp = 300 + i * 40;
  const price = 240 + i * 30;
  const badge = i < 4 ? 'featured' : i < 8 ? 'best-seller' : 'new-arrival';
  return {
    id,
    slug: `book-${id}`,
    title: `Sample Title ${id}`,
    author: `Sample Author ${authorId}`,
    authorId,
    category: cat.slug,
    categoryName: cat.name,
    isbn: `978-93-00000-${String(id).padStart(2, '0')}-0 (Sample)`,
    pages: 180 + i * 16,
    language: i % 3 === 0 ? 'English / Hindi' : 'English',
    binding: i % 2 === 0 ? 'Paperback' : 'Hardcover',
    mrp,
    price,
    color: BOOK_COLORS[i % BOOK_COLORS.length],
    badge,
    description:
      'Sample book listing migrated from the original static HTML storefront. Replace this title, author, ISBN, pricing, and synopsis with your live published catalog item.',
  };
});

export const BLOG_POSTS = [
  {
    slug: 'publishing-knowledge',
    tag: 'Article',
    title: 'Publishing Knowledge',
    date: 'March 2025',
    excerpt: 'From the Maa Akshara blog — perspectives on sharing academic research and supporting authors.',
    body: [
      'This article page has been migrated cleanly from the original Maa Akshara static site (publishing-knowledge.html).',
      'Maa Akshara Group of Publications works closely with educators, librarians, researchers, and emerging authors to transform carefully reviewed manuscripts into lasting academic books and peer-reviewed journals.',
      'Full editorial text for this March 2025 article can be updated here directly or connected to a Supabase blog table whenever you are ready.',
    ],
  },
  {
    slug: 'sample-article',
    tag: 'Sample',
    title: 'Sample article title',
    date: '2026',
    excerpt: 'Placeholder post card showing how additional editorial articles appear in the Maa Akshara blog.',
    body: [
      'This is a clearly labelled sample article card migrated from your original homepage preview.',
      'Replace with new announcements, book launch stories, call-for-papers notices, or author interviews.',
    ],
  },
];

export const FAQ_ITEMS = [
  {
    category: 'Journals',
    q: 'How do I read a journal?',
    a: 'Read the Index / Table of Contents page for free, create an account, and pay once via Razorpay to unlock the complete issue inside our protected browser-based PDF reader.',
  },
  {
    category: 'Journals',
    q: 'Can I download or print the journal PDF?',
    a: 'No. Digital journal editions are strictly licensed for online view-only reading to protect author copyrights.',
  },
  {
    category: 'Journals',
    q: 'How quickly is access activated after payment?',
    a: 'Immediately after our backend verifies your Razorpay payment signature. You can also access every unlocked journal anytime from My Dashboard → My Library.',
  },
  {
    category: 'Books & Orders',
    q: 'How do I order printed books or place a bulk order?',
    a: 'Add books to your Cart or submit a request via Publish → Bulk Orders for multi-copy institutional pricing. Enquiries are stored directly in Supabase and reviewed in the Admin Panel.',
  },
  {
    category: 'Publishing',
    q: 'How can I submit a manuscript to Maa Akshara Publications?',
    a: 'Visit the Publish Your Book page and fill out the Submit Manuscript form with your work title, contact details, and synopsis. Our editorial team will follow up.',
  },
];

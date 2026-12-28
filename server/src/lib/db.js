import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { env, useSupabase, STORAGE_PATHS } from '../config/env.js';
import { supabaseAdmin } from './supabase.js';
import { hashPassword, isUuid } from './security.js';

// =============================================================================
// Local persistent store (fallback when SUPABASE_URL is not configured)
// =============================================================================
let localCache = null;

function nowIso() {
  return new Date().toISOString();
}

async function createSeedData() {
  const adminId = crypto.randomUUID();
  const readerId = crypto.randomUUID();
  const catLis = crypto.randomUUID();
  const catEdu = crypto.randomUUID();
  const catTech = crypto.randomUUID();
  const catLit = crypto.randomUUID();
  const catSoc = crypto.randomUUID();
  const catRef = crypto.randomUUID();

  const jLibra = crypto.randomUUID();
  const jEdu = crypto.randomUUID();
  const jAi = crypto.randomUUID();
  const jLit = crypto.randomUUID();

  const planQuarter = crypto.randomUUID();
  const planAnnual = crypto.randomUUID();

  const adminHash = await hashPassword(env.defaultAdminPassword);
  const readerHash = await hashPassword('Reader@123456');

  const samplePaymentId = crypto.randomUUID();

  return {
    profiles: [
      {
        id: adminId,
        full_name: 'Editorial Administrator',
        email: env.defaultAdminEmail.toLowerCase(),
        password_hash: adminHash,
        phone: '+91 98765 00001',
        institution: 'Maa Akshara Group of Publications',
        role: 'admin',
        is_active: true,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: readerId,
        full_name: 'Dr. Kavita Sharma',
        email: 'reader@maaakshara.in',
        password_hash: readerHash,
        phone: '+91 98765 00002',
        institution: 'University Research Scholar',
        role: 'user',
        is_active: true,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ],
    categories: [
      {
        id: catLis,
        name: 'Library & Information Science',
        slug: 'library-information-science',
        description:
          'Peer-reviewed research on digital libraries, automation, information literacy, and emerging technologies in LIS.',
        color: '#0b1b3a',
        sort_order: 1,
        created_at: nowIso(),
      },
      {
        id: catEdu,
        name: 'Education & Pedagogy',
        slug: 'education-pedagogy',
        description:
          'Multidisciplinary education, NEP 2020 studies, curriculum design, and classroom methodologies.',
        color: '#1d4ed8',
        sort_order: 2,
        created_at: nowIso(),
      },
      {
        id: catTech,
        name: 'Technology & AI in Research',
        slug: 'technology-ai-research',
        description:
          'Artificial intelligence, ICT infrastructure, open-access repositories, and digital scholarship.',
        color: '#0f5a4a',
        sort_order: 3,
        created_at: nowIso(),
      },
      {
        id: catLit,
        name: 'Humanities & Literature',
        slug: 'humanities-literature',
        description:
          'Critical essays, Hindi and English literary scholarship, archival studies, and cultural criticism.',
        color: '#7a1d3a',
        sort_order: 4,
        created_at: nowIso(),
      },
      {
        id: catSoc,
        name: 'Social Sciences',
        slug: 'social-sciences',
        description:
          'Empirical research in public policy, sociology, economics, and regional development.',
        color: '#5a3a0f',
        sort_order: 5,
        created_at: nowIso(),
      },
      {
        id: catRef,
        name: 'Reference & Bibliometrics',
        slug: 'reference-bibliometrics',
        description:
          'Bibliometric analyses, DOAJ-indexed surveys, scholarly indexing, and institutional reference works.',
        color: '#3a1d7a',
        sort_order: 6,
        created_at: nowIso(),
      },
    ],
    journals: [
      {
        id: jLibra,
        title: 'Libra-Tech World',
        subtitle: 'An Indian Journal of Education, Library Information Science and Technology',
        slug: 'libra-tech-world-vol-2-issue-1-2026',
        description:
          'Our flagship peer-reviewed journal featuring eight scholarly papers covering NEP 2020 multidisciplinary libraries, ICT adoption in library work culture, digital vs. traditional information literacy, book fairs, DOAJ-indexed open access journals, ChatGPT for librarians, Koha implementation in college libraries, and a case study of automation at Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal.',
        issn: '3107-7072 (Print)',
        volume: 'Vol. 2',
        issue: 'Issue 1',
        publication_year: 2026,
        page_count: 68,
        language: 'English',
        publisher: 'Maa Akshara Group of Publications',
        editor_in_chief: 'Editorial Board, Maa Akshara Publications',
        price_inr: 99,
        mrp_inr: 199,
        category_id: catLis,
        cover_url: '/assets/covers/libra-tech-world.svg',
        preview_image_url: '/assets/journal-index.png',
        preview_pdf_path: '',
        full_pdf_path: 'libra-tech-world-vol-2-issue-1-2026.pdf',
        is_featured: true,
        is_published: true,
        views_count: 284,
        created_by: adminId,
        created_at: '2026-03-15T09:00:00.000Z',
        updated_at: nowIso(),
      },
      {
        id: jEdu,
        title: 'Shiksha Samvad',
        subtitle: 'Journal of Multidisciplinary Education & NEP 2020 Perspectives',
        slug: 'shiksha-samvad-vol-1-issue-2-2026',
        description:
          'Dedicated to innovative curriculum frameworks, teacher training, experiential learning, and assessment reform under the National Education Policy. (Sample catalog edition for demonstration — editable in Admin Panel.)',
        issn: 'Sample Issue',
        volume: 'Vol. 1',
        issue: 'Issue 2',
        publication_year: 2026,
        page_count: 52,
        language: 'English / Hindi',
        publisher: 'Maa Akshara Group of Publications',
        editor_in_chief: 'Editorial Board (Sample)',
        price_inr: 149,
        mrp_inr: 249,
        category_id: catEdu,
        cover_url: '/assets/covers/shiksha-samvad.svg',
        preview_image_url: '',
        preview_pdf_path: '',
        full_pdf_path: 'shiksha-samvad-vol-1-issue-2-2026.pdf',
        is_featured: true,
        is_published: true,
        views_count: 142,
        created_by: adminId,
        created_at: '2026-05-10T09:00:00.000Z',
        updated_at: nowIso(),
      },
      {
        id: jAi,
        title: 'Digital Scholarship Review',
        subtitle: 'Quarterly Review of AI, Open Access & Academic Computing',
        slug: 'digital-scholarship-review-vol-3-issue-1-2026',
        description:
          'Exploring generative AI ethics, automated indexing, institutional repositories, and scholarly communication metrics across Indian universities. (Sample catalog edition for demonstration — editable in Admin Panel.)',
        issn: 'Sample Issue',
        volume: 'Vol. 3',
        issue: 'Issue 1',
        publication_year: 2026,
        page_count: 60,
        language: 'English',
        publisher: 'Maa Akshara Group of Publications',
        editor_in_chief: 'Editorial Board (Sample)',
        price_inr: 199,
        mrp_inr: 299,
        category_id: catTech,
        cover_url: '/assets/covers/digital-scholarship-review.svg',
        preview_image_url: '',
        preview_pdf_path: '',
        full_pdf_path: 'digital-scholarship-review-vol-3-issue-1-2026.pdf',
        is_featured: true,
        is_published: true,
        views_count: 198,
        created_by: adminId,
        created_at: '2026-07-22T09:00:00.000Z',
        updated_at: nowIso(),
      },
      {
        id: jLit,
        title: 'Akshara Vimarsh',
        subtitle: 'Bi-Annual Journal of Indian Literature, Culture & Critical Thought',
        slug: 'akshara-vimarsh-vol-1-issue-1-2025',
        description:
          'Curated scholarly essays spanning contemporary Hindi and English literature, translation studies, folklore archives, and comparative poetics. (Sample catalog edition for demonstration — editable in Admin Panel.)',
        issn: 'Sample Issue',
        volume: 'Vol. 1',
        issue: 'Issue 1',
        publication_year: 2025,
        page_count: 48,
        language: 'Hindi / English',
        publisher: 'Maa Akshara Group of Publications',
        editor_in_chief: 'Editorial Board (Sample)',
        price_inr: 129,
        mrp_inr: 199,
        category_id: catLit,
        cover_url: '/assets/covers/akshara-vimarsh.svg',
        preview_image_url: '',
        preview_pdf_path: '',
        full_pdf_path: 'akshara-vimarsh-vol-1-issue-1-2025.pdf',
        is_featured: false,
        is_published: true,
        views_count: 96,
        created_by: adminId,
        created_at: '2025-11-18T09:00:00.000Z',
        updated_at: nowIso(),
      },
    ],
    journal_toc_items: [
      // Authentic Libra-Tech World contents from journal-index.png
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 1, title: 'Role of Library for Multidisciplinary Education and Skill-Based Learning in NEP 2020', authors: 'Dr. Sunil Kumar Upadhyay and Nandani Gautam', page_range: '05–09', start_page: 3, abstract: 'Examines how academic libraries catalyze multidisciplinary curricula and skill-oriented education aligned with NEP 2020 objectives.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 2, title: 'Leveraging Information and Communication Technologies to Improve Library Work Culture', authors: 'Dr Amandeep Kaur', page_range: '10–15', start_page: 4, abstract: 'Analyzes ICT-enabled workflows, staff readiness, and collaborative service transformation inside modern academic libraries.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 3, title: 'Assessing Digital and Traditional Information Literacy: A Comparative Analysis of Strategies, Skills, and Supremacy in Academic Resource Utilization', authors: 'Kavitha P and Dr. K. Ramasamy', page_range: '16–26', start_page: 5, abstract: 'Compares digital and traditional literacy competencies among postgraduate scholars and measures resource utilization outcomes.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 4, title: 'Understanding the Role of Book Fairs and Exhibitions in Promoting Reading Culture', authors: 'Dr. Tanuj Kumar Jain', page_range: '27–31', start_page: 6, abstract: 'Investigates community engagement, publisher outreach, and sustained reading habits driven by regional and national book fairs.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 5, title: 'DOAJ-Indexed Open Access Journals in Auxiliary Sciences of History (ASH): A Bibliometric Study', authors: 'Dr. Arup Kumar Mondal', page_range: '32–46', start_page: 7, abstract: 'Presents a bibliometric mapping of open-access journals in Auxiliary Sciences of History indexed in DOAJ.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 6, title: 'ChatGPT for Libraries and Librarians: Harnessing the Power of Chat GPT in Library Services: A Study', authors: 'Md Soleman Pharcy, Suparna Barman and Jiaur Rahaman', page_range: '47–55', start_page: 8, abstract: 'Explores practical reference, discovery, and citation support applications of conversational AI in library environments.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 7, title: 'Implementation and Effectiveness of Koha in College Libraries: Opportunities and Challenges', authors: 'Abhilasha Tyagi and Dr. Neetu Singh', page_range: '56–61', start_page: 9, abstract: 'Evaluates open-source Koha ILS deployment, cataloging efficiency, migration hurdles, and librarian training requirements.' },
      { id: crypto.randomUUID(), journal_id: jLibra, serial_no: 8, title: 'Pre and Post Problems of Library Automation: A Case Study of Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal', authors: 'Alka Mamoriya and Dr. Sonal Singh', page_range: '62–68', start_page: 10, abstract: 'Documents operational bottlenecks before and after automation at RGPV Bhopal with actionable recommendations.' },
      // Sample TOCs for demo journals
      { id: crypto.randomUUID(), journal_id: jEdu, serial_no: 1, title: 'Reimagining Undergraduate Assessment under the Multidisciplinary Framework', authors: 'Sample Author A', page_range: '01–12', start_page: 3, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jEdu, serial_no: 2, title: 'Faculty Readiness for Blended Pedagogy in Rural Higher Education', authors: 'Sample Author B', page_range: '13–26', start_page: 4, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jEdu, serial_no: 3, title: 'Academic Bank of Credits: Implementation Insights from State Universities', authors: 'Sample Author C', page_range: '27–40', start_page: 5, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jAi, serial_no: 1, title: 'Responsible Use of Large Language Models in Peer-Review Workflows', authors: 'Sample Author D', page_range: '01–16', start_page: 3, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jAi, serial_no: 2, title: 'Semantic Discovery and Metadata Enrichment in Open Repositories', authors: 'Sample Author E', page_range: '17–34', start_page: 4, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jAi, serial_no: 3, title: 'Citation Integrity Checks Using Automated Cross-Reference Pipelines', authors: 'Sample Author F', page_range: '35–52', start_page: 5, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jLit, serial_no: 1, title: 'Translation as Cultural Dialogue in Contemporary Hindi Fiction', authors: 'Sample Author G', page_range: '01–18', start_page: 3, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
      { id: crypto.randomUUID(), journal_id: jLit, serial_no: 2, title: 'Preserving Regional Oral Traditions Through Digital Archives', authors: 'Sample Author H', page_range: '19–36', start_page: 4, abstract: 'Sample entry — replace with published journal content via Admin Panel.' },
    ],
    subscription_plans: [
      {
        id: planQuarter,
        name: 'Quarterly Scholar Pass',
        slug: 'quarterly-scholar',
        description: 'Unlimited view-only access to all published Maa Akshara journals for 90 days.',
        duration_days: 90,
        price_inr: 299,
        is_active: true,
        features: [
          'Read every published journal in the library',
          'Instant access to new issues released during quarter',
          'Secure watermarked browser reader with TOC jump',
          'Payment receipts available in your dashboard',
        ],
        created_at: nowIso(),
      },
      {
        id: planAnnual,
        name: 'Annual Researcher Pass',
        slug: 'annual-all-access',
        description: 'Full year unlimited view-only access across every category, back issue, and new release.',
        duration_days: 365,
        price_inr: 799,
        is_active: true,
        features: [
          'Unlimited access to all current & back issues',
          'All upcoming 2026–2027 releases included',
          'Cross-device secure browser reader',
          'Priority support from Maa Akshara editorial desk',
        ],
        created_at: nowIso(),
      },
    ],
    payments: [
      {
        id: samplePaymentId,
        user_id: readerId,
        journal_id: jLibra,
        plan_id: null,
        payment_type: 'journal',
        razorpay_order_id: 'order_demo_seed_001',
        razorpay_payment_id: 'pay_demo_seed_001',
        razorpay_signature: 'verified_seed_signature',
        amount_paise: 9900,
        currency: 'INR',
        status: 'paid',
        is_verified: true,
        mode: 'demo',
        metadata: { journal_title: 'Libra-Tech World' },
        created_at: '2026-10-12T10:30:00.000Z',
        updated_at: '2026-10-12T10:30:05.000Z',
      },
    ],
    user_journal_access: [
      {
        id: crypto.randomUUID(),
        user_id: readerId,
        journal_id: jLibra,
        payment_id: samplePaymentId,
        granted_via: 'purchase',
        granted_at: '2026-10-12T10:30:05.000Z',
        expires_at: null,
      },
    ],
    subscriptions: [],
    reading_logs: [
      {
        id: crypto.randomUUID(),
        user_id: readerId,
        journal_id: jLibra,
        last_page: 4,
        opens_count: 5,
        last_read_at: '2026-12-20T14:20:00.000Z',
      },
    ],
    contact_messages: [
      {
        id: crypto.randomUUID(),
        name: 'Prof. Arvind Mishra',
        email: 'arvind.mishra@example.edu',
        subject: 'Institutional Access for University Library',
        message: 'We would like to inquire about annual multi-reader institutional access for our Department of Library Science.',
        status: 'new',
        created_at: '2026-12-18T11:15:00.000Z',
      },
    ],
    newsletter_subscribers: [
      {
        id: crypto.randomUUID(),
        email: 'researcher@example.edu',
        created_at: '2026-12-01T08:00:00.000Z',
      },
    ],
  };
}

async function loadLocalDb() {
  if (localCache) return localCache;
  await fsp.mkdir(path.dirname(STORAGE_PATHS.dataFile), { recursive: true });
  if (fs.existsSync(STORAGE_PATHS.dataFile)) {
    const raw = await fsp.readFile(STORAGE_PATHS.dataFile, 'utf8');
    localCache = JSON.parse(raw);
  } else {
    localCache = await createSeedData();
    await saveLocalDb();
  }
  return localCache;
}

async function saveLocalDb() {
  if (!localCache) return;
  const tmp = `${STORAGE_PATHS.dataFile}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(localCache, null, 2), 'utf8');
  await fsp.rename(tmp, STORAGE_PATHS.dataFile);
}

// =============================================================================
// Unified Data Access Layer
// =============================================================================
export const db = {
  isSupabase: () => useSupabase,

  async init() {
    if (useSupabase) {
      return;
    }
    await loadLocalDb();
  },

  // ── Profiles / Users ──────────────────────────────────────────────────────
  async findUserByEmail(email) {
    const normalized = String(email || '').toLowerCase().trim();
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .ilike('email', normalized)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.profiles.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id) {
    if (!id || (useSupabase && !isUuid(id))) return null;
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.profiles.find((u) => u.id === id) || null;
  },

  async createUser(payload) {
    const record = {
      id: crypto.randomUUID(),
      full_name: payload.full_name,
      email: payload.email.toLowerCase().trim(),
      password_hash: payload.password_hash,
      phone: payload.phone || '',
      institution: payload.institution || '',
      role: payload.role || 'user',
      is_active: true,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('profiles').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.profiles.push(record);
    await saveLocalDb();
    return record;
  },

  async updateUser(id, patch) {
    const safePatch = { ...patch, updated_at: nowIso() };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .update(safePatch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const idx = store.profiles.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    store.profiles[idx] = { ...store.profiles[idx], ...safePatch };
    await saveLocalDb();
    return store.profiles[idx];
  },

  async listUsers() {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return [...store.profiles].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  // ── Categories ────────────────────────────────────────────────────────────
  async listCategories() {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return [...store.categories].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  },

  async findCategoryBySlug(slug) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.categories.find((c) => c.slug === slug) || null;
  },

  async createCategory(payload) {
    const record = {
      id: crypto.randomUUID(),
      name: payload.name,
      slug: payload.slug,
      description: payload.description || '',
      color: payload.color || '#1d4ed8',
      sort_order: Number(payload.sort_order || 0),
      created_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('categories').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.categories.push(record);
    await saveLocalDb();
    return record;
  },

  async updateCategory(id, patch) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const idx = store.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    store.categories[idx] = { ...store.categories[idx], ...patch };
    await saveLocalDb();
    return store.categories[idx];
  },

  async deleteCategory(id) {
    if (useSupabase) {
      const { error } = await supabaseAdmin.from('categories').delete().eq('id', id);
      if (error) throw error;
      return true;
    }
    const store = await loadLocalDb();
    store.categories = store.categories.filter((c) => c.id !== id);
    store.journals.forEach((j) => {
      if (j.category_id === id) j.category_id = null;
    });
    await saveLocalDb();
    return true;
  },

  // ── Journals ──────────────────────────────────────────────────────────────
  async listJournals({ includeUnpublished = false } = {}) {
    if (useSupabase) {
      let query = supabaseAdmin
        .from('journals')
        .select('*')
        .order('created_at', { ascending: false });
      if (!includeUnpublished) query = query.eq('is_published', true);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.journals
      .filter((j) => includeUnpublished || j.is_published)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async findJournalBySlug(slug) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('journals')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.journals.find((j) => j.slug === slug) || null;
  },

  async findJournalById(id) {
    if (!id || (useSupabase && !isUuid(id))) return null;
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('journals')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.journals.find((j) => j.id === id) || null;
  },

  async createJournal(payload) {
    const record = {
      id: crypto.randomUUID(),
      title: payload.title,
      subtitle: payload.subtitle || '',
      slug: payload.slug,
      description: payload.description || '',
      issn: payload.issn || '',
      volume: payload.volume || '',
      issue: payload.issue || '',
      publication_year: Number(payload.publication_year || new Date().getFullYear()),
      page_count: Number(payload.page_count || 0),
      language: payload.language || 'English',
      publisher: payload.publisher || 'Maa Akshara Group of Publications',
      editor_in_chief: payload.editor_in_chief || '',
      price_inr: Number(payload.price_inr || 0),
      mrp_inr: Number(payload.mrp_inr || payload.price_inr || 0),
      category_id: isUuid(payload.category_id) ? payload.category_id : null,
      cover_url: payload.cover_url || '',
      preview_image_url: payload.preview_image_url || '',
      preview_pdf_path: payload.preview_pdf_path || '',
      full_pdf_path: payload.full_pdf_path || '',
      is_featured: Boolean(payload.is_featured),
      is_published: payload.is_published !== false,
      views_count: 0,
      created_by: payload.created_by || null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('journals').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.journals.push(record);
    await saveLocalDb();
    return record;
  },

  async updateJournal(id, patch) {
    const safePatch = { ...patch, updated_at: nowIso() };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('journals')
        .update(safePatch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const idx = store.journals.findIndex((j) => j.id === id);
    if (idx === -1) return null;
    store.journals[idx] = { ...store.journals[idx], ...safePatch };
    await saveLocalDb();
    return store.journals[idx];
  },

  async deleteJournal(id) {
    if (useSupabase) {
      const { error } = await supabaseAdmin.from('journals').delete().eq('id', id);
      if (error) throw error;
      return true;
    }
    const store = await loadLocalDb();
    store.journals = store.journals.filter((j) => j.id !== id);
    store.journal_toc_items = store.journal_toc_items.filter((t) => t.journal_id !== id);
    await saveLocalDb();
    return true;
  },

  async incrementJournalViews(id) {
    if (useSupabase) {
      const j = await this.findJournalById(id);
      if (j) {
        await supabaseAdmin
          .from('journals')
          .update({ views_count: Number(j.views_count || 0) + 1 })
          .eq('id', id);
      }
      return;
    }
    const store = await loadLocalDb();
    const j = store.journals.find((x) => x.id === id);
    if (j) {
      j.views_count = Number(j.views_count || 0) + 1;
      await saveLocalDb();
    }
  },

  async registerJournalFile({
    journal_id,
    file_kind,
    bucket_id,
    object_path,
    original_name = '',
    mime_type = 'application/pdf',
    size_bytes = 0,
    uploaded_by = null,
  }) {
    if (!useSupabase || !supabaseAdmin) return null;
    // Deactivate previous active entry for same journal + kind
    await supabaseAdmin
      .from('journal_files')
      .update({ is_active: false })
      .eq('journal_id', journal_id)
      .eq('file_kind', file_kind)
      .eq('is_active', true);

    const { data, error } = await supabaseAdmin
      .from('journal_files')
      .upsert(
        {
          journal_id,
          file_kind,
          bucket_id,
          object_path,
          original_name,
          mime_type,
          size_bytes,
          is_active: true,
          uploaded_by: isUuid(uploaded_by) ? uploaded_by : null,
        },
        { onConflict: 'bucket_id,object_path' }
      )
      .select()
      .single();
    if (error) {
      console.warn('[journal_files] Could not register file metadata:', error.message);
      return null;
    }
    return data;
  },

  // ── Table of Contents ─────────────────────────────────────────────────────
  async getJournalToc(journalId) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('journal_toc_items')
        .select('*')
        .eq('journal_id', journalId)
        .order('serial_no', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.journal_toc_items
      .filter((t) => t.journal_id === journalId)
      .sort((a, b) => a.serial_no - b.serial_no);
  },

  async replaceJournalToc(journalId, items) {
    const clean = (items || []).map((item, idx) => ({
      id: crypto.randomUUID(),
      journal_id: journalId,
      serial_no: Number(item.serial_no || idx + 1),
      title: String(item.title || '').trim(),
      authors: String(item.authors || '').trim(),
      page_range: String(item.page_range || '').trim(),
      start_page: Math.max(1, Number(item.start_page || 1)),
      abstract: String(item.abstract || '').trim(),
    }));
    if (useSupabase) {
      await supabaseAdmin.from('journal_toc_items').delete().eq('journal_id', journalId);
      if (clean.length) {
        const { error } = await supabaseAdmin.from('journal_toc_items').insert(clean);
        if (error) throw error;
      }
      return clean;
    }
    const store = await loadLocalDb();
    store.journal_toc_items = store.journal_toc_items.filter((t) => t.journal_id !== journalId);
    store.journal_toc_items.push(...clean);
    await saveLocalDb();
    return clean;
  },

  // ── Subscription Plans ────────────────────────────────────────────────────
  async listSubscriptionPlans({ includeInactive = false } = {}) {
    if (useSupabase) {
      let query = supabaseAdmin.from('subscription_plans').select('*').order('price_inr');
      if (!includeInactive) query = query.eq('is_active', true);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.subscription_plans
      .filter((p) => includeInactive || p.is_active)
      .sort((a, b) => Number(a.price_inr) - Number(b.price_inr));
  },

  async findPlanById(id) {
    if (!id || (useSupabase && !isUuid(id))) return null;
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('subscription_plans')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.subscription_plans.find((p) => p.id === id) || null;
  },

  async createPlan(payload) {
    const record = {
      id: crypto.randomUUID(),
      name: payload.name,
      slug: payload.slug,
      description: payload.description || '',
      duration_days: Number(payload.duration_days || 90),
      price_inr: Number(payload.price_inr || 299),
      is_active: payload.is_active !== false,
      features: Array.isArray(payload.features) ? payload.features : [],
      created_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('subscription_plans').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.subscription_plans.push(record);
    await saveLocalDb();
    return record;
  },

  async updatePlan(id, patch) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('subscription_plans')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const idx = store.subscription_plans.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.subscription_plans[idx] = { ...store.subscription_plans[idx], ...patch };
    await saveLocalDb();
    return store.subscription_plans[idx];
  },

  // ── Payments ──────────────────────────────────────────────────────────────
  async createPayment(payload) {
    const record = {
      id: crypto.randomUUID(),
      user_id: payload.user_id,
      journal_id: payload.journal_id || null,
      plan_id: payload.plan_id || null,
      payment_type: payload.payment_type || 'journal',
      razorpay_order_id: payload.razorpay_order_id,
      razorpay_payment_id: payload.razorpay_payment_id || null,
      razorpay_signature: payload.razorpay_signature || null,
      amount_paise: Number(payload.amount_paise),
      currency: payload.currency || 'INR',
      status: payload.status || 'created',
      is_verified: Boolean(payload.is_verified),
      mode: payload.mode || 'test',
      metadata: payload.metadata || {},
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('payments').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.payments.push(record);
    await saveLocalDb();
    return record;
  },

  async findPaymentByOrderId(orderId) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .select('*')
        .eq('razorpay_order_id', orderId)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    return store.payments.find((p) => p.razorpay_order_id === orderId) || null;
  },

  async updatePayment(id, patch) {
    const safePatch = { ...patch, updated_at: nowIso() };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .update(safePatch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const idx = store.payments.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.payments[idx] = { ...store.payments[idx], ...safePatch };
    await saveLocalDb();
    return store.payments[idx];
  },

  async listPaymentsByUser(userId) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.payments
      .filter((p) => p.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async listAllPayments() {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return [...store.payments].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  // ── User Journal Access ───────────────────────────────────────────────────
  async listAccessByUser(userId) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('user_journal_access')
        .select('*')
        .eq('user_id', userId)
        .is('revoked_at', null);
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.user_journal_access.filter((a) => a.user_id === userId && !a.revoked_at);
  },

  async listAllAccess() {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('user_journal_access')
        .select('*')
        .is('revoked_at', null);
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.user_journal_access.filter((a) => !a.revoked_at);
  },

  async grantJournalAccess({ user_id, journal_id, payment_id = null, granted_via = 'purchase', expires_at = null }) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('user_journal_access')
        .upsert(
          {
            user_id,
            journal_id,
            payment_id,
            granted_via,
            expires_at,
            granted_at: nowIso(),
            revoked_at: null,
            revoked_by: null,
          },
          { onConflict: 'user_id,journal_id' }
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const existingIdx = store.user_journal_access.findIndex(
      (a) => a.user_id === user_id && a.journal_id === journal_id
    );
    const record = {
      id: existingIdx >= 0 ? store.user_journal_access[existingIdx].id : crypto.randomUUID(),
      user_id,
      journal_id,
      payment_id,
      granted_via,
      granted_at: nowIso(),
      expires_at,
    };
    if (existingIdx >= 0) {
      store.user_journal_access[existingIdx] = record;
    } else {
      store.user_journal_access.push(record);
    }
    await saveLocalDb();
    return record;
  },

  async revokeJournalAccess(userId, journalId) {
    if (useSupabase) {
      const { error } = await supabaseAdmin
        .from('user_journal_access')
        .delete()
        .eq('user_id', userId)
        .eq('journal_id', journalId);
      if (error) throw error;
      return true;
    }
    const store = await loadLocalDb();
    store.user_journal_access = store.user_journal_access.filter(
      (a) => !(a.user_id === userId && a.journal_id === journalId)
    );
    await saveLocalDb();
    return true;
  },

  // ── Subscriptions ─────────────────────────────────────────────────────────
  async createSubscription({ user_id, plan_id, payment_id = null, duration_days = 90 }) {
    const starts = new Date();
    const ends = new Date(starts.getTime() + Number(duration_days) * 86400000);
    const record = {
      id: crypto.randomUUID(),
      user_id,
      plan_id,
      payment_id,
      status: 'active',
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      created_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('subscriptions').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.subscriptions.push(record);
    await saveLocalDb();
    return record;
  },

  async getActiveSubscription(userId) {
    const now = Date.now();
    const subs = await this.listSubscriptionsByUser(userId);
    return (
      subs.find((s) => s.status === 'active' && new Date(s.ends_at).getTime() > now) || null
    );
  },

  async listSubscriptionsByUser(userId) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .order('ends_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.subscriptions
      .filter((s) => s.user_id === userId)
      .sort((a, b) => b.ends_at.localeCompare(a.ends_at));
  },

  async listAllSubscriptions() {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('subscriptions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return [...store.subscriptions].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateSubscription(id, patch) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('subscriptions')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const idx = store.subscriptions.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    store.subscriptions[idx] = { ...store.subscriptions[idx], ...patch };
    await saveLocalDb();
    return store.subscriptions[idx];
  },

  // ── Reading Logs ──────────────────────────────────────────────────────────
  async recordReadingLog(userId, journalId, lastPage = 1) {
    if (useSupabase) {
      const { data: existing } = await supabaseAdmin
        .from('reading_logs')
        .select('*')
        .eq('user_id', userId)
        .eq('journal_id', journalId)
        .maybeSingle();
      const opens_count = existing ? Number(existing.opens_count || 0) + 1 : 1;
      const { data, error } = await supabaseAdmin
        .from('reading_logs')
        .upsert(
          {
            user_id: userId,
            journal_id: journalId,
            last_page: Math.max(1, Number(lastPage || existing?.last_page || 1)),
            opens_count,
            last_read_at: nowIso(),
          },
          { onConflict: 'user_id,journal_id' }
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const existing = store.reading_logs.find(
      (r) => r.user_id === userId && r.journal_id === journalId
    );
    if (existing) {
      existing.last_page = Math.max(1, Number(lastPage || existing.last_page || 1));
      existing.opens_count = Number(existing.opens_count || 0) + 1;
      existing.last_read_at = nowIso();
      await saveLocalDb();
      return existing;
    }
    const record = {
      id: crypto.randomUUID(),
      user_id: userId,
      journal_id: journalId,
      last_page: Math.max(1, Number(lastPage || 1)),
      opens_count: 1,
      last_read_at: nowIso(),
    };
    store.reading_logs.push(record);
    await saveLocalDb();
    return record;
  },

  async listReadingLogsByUser(userId) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('reading_logs')
        .select('*')
        .eq('user_id', userId)
        .order('last_read_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return store.reading_logs
      .filter((r) => r.user_id === userId)
      .sort((a, b) => b.last_read_at.localeCompare(a.last_read_at));
  },

  // ── Contact Messages & Newsletter ─────────────────────────────────────────
  async createContactMessage(payload) {
    const record = {
      id: crypto.randomUUID(),
      name: payload.name,
      email: payload.email,
      subject: payload.subject,
      message: payload.message,
      status: 'new',
      created_at: nowIso(),
    };
    if (useSupabase) {
      const { data, error } = await supabaseAdmin.from('contact_messages').insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    store.contact_messages.push(record);
    await saveLocalDb();
    return record;
  },

  async listContactMessages() {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = await loadLocalDb();
    return [...store.contact_messages].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateContactStatus(id, status) {
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('contact_messages')
        .update({ status })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const msg = store.contact_messages.find((m) => m.id === id);
    if (!msg) return null;
    msg.status = status;
    await saveLocalDb();
    return msg;
  },

  async addNewsletterSubscriber(email) {
    const normalized = String(email).toLowerCase().trim();
    if (useSupabase) {
      const { data, error } = await supabaseAdmin
        .from('newsletter_subscribers')
        .upsert({ email: normalized }, { onConflict: 'email' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const store = await loadLocalDb();
    const existing = store.newsletter_subscribers.find((s) => s.email === normalized);
    if (existing) return existing;
    const record = { id: crypto.randomUUID(), email: normalized, created_at: nowIso() };
    store.newsletter_subscribers.push(record);
    await saveLocalDb();
    return record;
  },

  // ── Helper: Check Effective Journal Access ────────────────────────────────
  async checkJournalAccess(user, journalId) {
    if (!user) return { hasAccess: false, source: null };
    if (user.role === 'admin') return { hasAccess: true, source: 'admin' };

    const grants = await this.listAccessByUser(user.id);
    const now = Date.now();
    const direct = grants.find(
      (g) => g.journal_id === journalId && (!g.expires_at || new Date(g.expires_at).getTime() > now)
    );
    if (direct) return { hasAccess: true, source: direct.granted_via || 'purchase' };

    const activeSub = await this.getActiveSubscription(user.id);
    if (activeSub) return { hasAccess: true, source: 'subscription' };

    return { hasAccess: false, source: null };
  },
};

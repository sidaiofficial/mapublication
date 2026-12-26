-- =============================================================================
-- Maa Akshara Publications — Initial Seed Data
-- Run AFTER supabase/schema.sql
-- Includes authentic Libra-Tech World Vol. 2 Issue 1 (2026) data
-- =============================================================================

insert into public.categories (name, slug, description, color, sort_order) values
  ('Library & Information Science', 'library-information-science', 'Peer-reviewed research on digital libraries, automation, information literacy, and emerging technologies in LIS.', '#0b1b3a', 1),
  ('Education & Pedagogy', 'education-pedagogy', 'Multidisciplinary education, NEP 2020 studies, curriculum design, and teaching methodologies.', '#1d4ed8', 2),
  ('Technology & AI in Research', 'technology-ai-research', 'Applications of artificial intelligence, ICT, open-access platforms, and computational tools in academia.', '#0f5a4a', 3),
  ('Humanities & Literature', 'humanities-literature', 'Critical essays, Hindi and English literary scholarship, historical archives, and cultural studies.', '#7a1d3a', 4),
  ('Social Sciences', 'social-sciences', 'Empirical studies, public policy, sociology, economics, and regional development.', '#5a3a0f', 5),
  ('Reference & Bibliometrics', 'reference-bibliometrics', 'Bibliometric analyses, DOAJ studies, academic indexing, and institutional reference works.', '#3a1d7a', 6)
on conflict (slug) do nothing;

-- Subscription Plans
insert into public.subscription_plans (name, slug, description, duration_days, price_inr, is_active, features) values
  ('Quarterly Scholar Pass', 'quarterly-scholar', 'Unlimited view-only access to all published Maa Akshara journals for 90 days.', 90, 299, true,
   '["Read every journal in the library","Instant access to new issues released in quarter","Secure watermarked reader with TOC jump","Priority support from editorial desk"]'::jsonb),
  ('Annual Institutional / Researcher Pass', 'annual-all-access', 'Full year unlimited view-only access across every category, back issue, and new release.', 365, 799, true,
   '["Unlimited access to all current & back issues","All upcoming 2026–2027 releases included","Cross-device secure browser reader","GST-ready payment receipt in dashboard"]'::jsonb)
on conflict (slug) do nothing;

-- Flagship Journal: Libra-Tech World (Vol. 2, Issue 1, 2026)
insert into public.journals (
  title, subtitle, slug, description, issn, volume, issue, publication_year, page_count,
  language, publisher, editor_in_chief, price_inr, mrp_inr, category_id,
  cover_url, preview_image_url, full_pdf_path, is_featured, is_published
)
select
  'Libra-Tech World',
  'An Indian Journal of Education, Library Information Science and Technology',
  'libra-tech-world-vol-2-issue-1-2026',
  'Peer-reviewed journal featuring eight scholarly papers covering NEP 2020 multidisciplinary libraries, ICT adoption, information literacy, book fairs, DOAJ-indexed open access journals, ChatGPT in library services, Koha implementation, and university library automation case studies.',
  '3107-7072 (Print)',
  'Vol. 2',
  'Issue 1',
  2026,
  68,
  'English',
  'Maa Akshara Group of Publications',
  'Editorial Board, Maa Akshara Publications',
  99,
  199,
  c.id,
  '/assets/covers/libra-tech-world.svg',
  '/assets/journal-index.png',
  'libra-tech-world-vol-2-issue-1-2026.pdf',
  true,
  true
from public.categories c where c.slug = 'library-information-science'
on conflict (slug) do nothing;

-- Register private PDF metadata row (upload matching file to bucket: journal-pdfs)
insert into public.journal_files (
  journal_id, file_kind, bucket_id, object_path, original_name, mime_type, version_no, is_active
)
select
  j.id,
  'full_pdf',
  'journal-pdfs',
  'libra-tech-world-vol-2-issue-1-2026.pdf',
  'Libra-Tech-World-Vol2-Issue1-2026.pdf',
  'application/pdf',
  1,
  true
from public.journals j
where j.slug = 'libra-tech-world-vol-2-issue-1-2026'
on conflict (bucket_id, object_path) do nothing;

-- Authentic Table of Contents from journal-index.png
insert into public.journal_toc_items (journal_id, serial_no, title, authors, page_range, start_page)
select j.id, t.serial_no, t.title, t.authors, t.page_range, t.start_page
from public.journals j
cross join (values
  (1, 'Role of Library for Multidisciplinary Education and Skill-Based Learning in NEP 2020', 'Dr. Sunil Kumar Upadhyay and Nandani Gautam', '05–09', 3),
  (2, 'Leveraging Information and Communication Technologies to Improve Library Work Culture', 'Dr Amandeep Kaur', '10–15', 4),
  (3, 'Assessing Digital and Traditional Information Literacy: A Comparative Analysis of Strategies, Skills, and Supremacy in Academic Resource Utilization', 'Kavitha P and Dr. K. Ramasamy', '16–26', 5),
  (4, 'Understanding the Role of Book Fairs and Exhibitions in Promoting Reading Culture', 'Dr. Tanuj Kumar Jain', '27–31', 6),
  (5, 'DOAJ-Indexed Open Access Journals in Auxiliary Sciences of History (ASH): A Bibliometric Study', 'Dr. Arup Kumar Mondal', '32–46', 7),
  (6, 'ChatGPT for Libraries and Librarians: Harnessing the Power of Chat GPT in Library Services: A Study', 'Md Soleman Pharcy, Suparna Barman and Jiaur Rahaman', '47–55', 8),
  (7, 'Implementation and Effectiveness of Koha in College Libraries: Opportunities and Challenges', 'Abhilasha Tyagi and Dr. Neetu Singh', '56–61', 9),
  (8, 'Pre and Post Problems of Library Automation: A Case Study of Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal', 'Alka Mamoriya and Dr. Sonal Singh', '62–68', 10)
) as t(serial_no, title, authors, page_range, start_page)
where j.slug = 'libra-tech-world-vol-2-issue-1-2026'
on conflict (journal_id, serial_no) do nothing;

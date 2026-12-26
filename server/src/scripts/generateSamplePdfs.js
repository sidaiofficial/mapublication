import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { STORAGE_PATHS } from '../config/env.js';

const JOURNALS = [
  {
    file: 'libra-tech-world-vol-2-issue-1-2026.pdf',
    title: 'Libra-Tech World',
    subtitle: 'An Indian Journal of Education, Library Information Science and Technology',
    issn: 'ISSN: 3107-7072 (Print)',
    issueLine: 'Year 2026  •  Vol No. 2  •  Issue No. 1',
    accent: '#0b1b3a',
    papers: [
      {
        no: 1,
        title: 'Role of Library for Multidisciplinary Education and Skill-Based Learning in NEP 2020',
        authors: 'Dr. Sunil Kumar Upadhyay and Nandani Gautam',
        range: '05–09',
        body: 'The National Education Policy (NEP) 2020 places multidisciplinary learning and skill acquisition at the center of higher education reform in India. Academic libraries are uniquely positioned to serve as collaborative learning commons connecting humanities, sciences, digital fluency, and vocational readiness.',
      },
      {
        no: 2,
        title: 'Leveraging Information and Communication Technologies to Improve Library Work Culture',
        authors: 'Dr Amandeep Kaur',
        range: '10–15',
        body: 'Modern Information and Communication Technologies reshape not only catalog discovery and patron access, but also internal workflows, team collaboration, and service morale among library professionals. This study examines best practices for sustainable digital work culture.',
      },
      {
        no: 3,
        title: 'Assessing Digital and Traditional Information Literacy: A Comparative Analysis of Strategies, Skills, and Supremacy in Academic Resource Utilization',
        authors: 'Kavitha P and Dr. K. Ramasamy',
        range: '16–26',
        body: 'Academic resource utilization depends on a balanced combination of traditional bibliographic evaluation and contemporary digital search strategies. This comparative study analyzes how students navigate print archives alongside peer-reviewed electronic databases.',
      },
      {
        no: 4,
        title: 'Understanding the Role of Book Fairs and Exhibitions in Promoting Reading Culture',
        authors: 'Dr. Tanuj Kumar Jain',
        range: '27–31',
        body: 'Book fairs and literary exhibitions bring publishers, educators, authors, and first-time readers into shared civic spaces. Beyond sales, they cultivate intellectual curiosity, regional language discovery, and lifelong reading habits across generations.',
      },
      {
        no: 5,
        title: 'DOAJ-Indexed Open Access Journals in Auxiliary Sciences of History (ASH): A Bibliometric Study',
        authors: 'Dr. Arup Kumar Mondal',
        range: '32–46',
        body: 'This bibliometric analysis surveys open-access journals indexed in the Directory of Open Access Journals (DOAJ) within Auxiliary Sciences of History, documenting publication frequencies, licensing trends, geographic distribution, and editorial standards.',
      },
      {
        no: 6,
        title: 'ChatGPT for Libraries and Librarians: Harnessing the Power of Chat GPT in Library Services: A Study',
        authors: 'Md Soleman Pharcy, Suparna Barman and Jiaur Rahaman',
        range: '47–55',
        body: 'Conversational AI systems create promising opportunities for reference triage, metadata drafting, multilingual patron assistance, and research orientation—while requiring transparent institutional policies on accuracy, privacy, and academic integrity.',
      },
      {
        no: 7,
        title: 'Implementation and Effectiveness of Koha in College Libraries: Opportunities and Challenges',
        authors: 'Abhilasha Tyagi and Dr. Neetu Singh',
        range: '56–61',
        body: 'Koha remains one of the most widely adopted open-source Integrated Library Systems across Indian college libraries. This study evaluates cataloging productivity, OPAC usability, migration challenges, and staff training outcomes.',
      },
      {
        no: 8,
        title: 'Pre and Post Problems of Library Automation: A Case Study of Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal',
        authors: 'Alka Mamoriya and Dr. Sonal Singh',
        range: '62–68',
        body: 'Transitioning a university library from manual registers to automated circulation and digital inventory involves both technical and organizational hurdles. This case study compares pre- and post-automation realities at RGPV Bhopal and offers practical remediation guidance.',
      },
    ],
  },
  {
    file: 'shiksha-samvad-vol-1-issue-2-2026.pdf',
    title: 'Shiksha Samvad',
    subtitle: 'Journal of Multidisciplinary Education & NEP 2020 Perspectives (Sample Edition)',
    issn: 'Sample Catalog Edition',
    issueLine: 'Year 2026  •  Vol No. 1  •  Issue No. 2',
    accent: '#17388e',
    papers: [
      { no: 1, title: 'Reimagining Undergraduate Assessment under the Multidisciplinary Framework', authors: 'Sample Author A', range: '01–12', body: 'Sample journal paper page generated for testing the secure browser-based PDF reader. Upload the official publication PDF via the Admin Panel.' },
      { no: 2, title: 'Faculty Readiness for Blended Pedagogy in Rural Higher Education', authors: 'Sample Author B', range: '13–26', body: 'Sample journal paper page demonstrating multi-page navigation, dynamic user watermarking, zoom controls, and Table of Contents jump links.' },
      { no: 3, title: 'Academic Bank of Credits: Implementation Insights from State Universities', authors: 'Sample Author C', range: '27–40', body: 'Sample journal paper page illustrating protected canvas rendering with no direct download URL exposure.' },
    ],
  },
  {
    file: 'digital-scholarship-review-vol-3-issue-1-2026.pdf',
    title: 'Digital Scholarship Review',
    subtitle: 'Quarterly Review of AI, Open Access & Academic Computing (Sample Edition)',
    issn: 'Sample Catalog Edition',
    issueLine: 'Year 2026  •  Vol No. 3  •  Issue No. 1',
    accent: '#0f5a4a',
    papers: [
      { no: 1, title: 'Responsible Use of Large Language Models in Peer-Review Workflows', authors: 'Sample Author D', range: '01–16', body: 'Sample edition page ready to be replaced by an administrator uploading the published journal PDF.' },
      { no: 2, title: 'Semantic Discovery and Metadata Enrichment in Open Repositories', authors: 'Sample Author E', range: '17–34', body: 'Sample edition page showing editorial typography and watermarked view-only rendering.' },
      { no: 3, title: 'Citation Integrity Checks Using Automated Cross-Reference Pipelines', authors: 'Sample Author F', range: '35–52', body: 'Sample edition page verifying server-side streaming and entitlement enforcement.' },
    ],
  },
  {
    file: 'akshara-vimarsh-vol-1-issue-1-2025.pdf',
    title: 'Akshara Vimarsh',
    subtitle: 'Bi-Annual Journal of Indian Literature, Culture & Critical Thought (Sample Edition)',
    issn: 'Sample Catalog Edition',
    issueLine: 'Year 2025  •  Vol No. 1  •  Issue No. 1',
    accent: '#7a1d3a',
    papers: [
      { no: 1, title: 'Translation as Cultural Dialogue in Contemporary Hindi Fiction', authors: 'Sample Author G', range: '01–18', body: 'Sample literary journal page demonstrating the Maa Akshara secure PDF reader.' },
      { no: 2, title: 'Preserving Regional Oral Traditions Through Digital Archives', authors: 'Sample Author H', range: '19–36', body: 'Sample literary journal page replaceable from the Admin Panel at any time.' },
    ],
  },
];

function generateJournalPdf(journal) {
  return new Promise((resolve, reject) => {
    const outPath = path.join(STORAGE_PATHS.privatePdfs, journal.file);
    const doc = new PDFDocument({ size: 'A4', margin: 54 });
    const stream = fs.createWriteStream(outPath);

    doc.pipe(stream);

    // ── Page 1: Cover ────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, doc.page.height).fill(journal.accent);
    doc.rect(36, 36, doc.page.width - 72, doc.page.height - 72).lineWidth(1.5).stroke('#c9a24b');

    doc.fillColor('#e5c878').font('Helvetica-Bold').fontSize(11).text(journal.issn, 64, 72);
    doc.fillColor('#cfd7ee').font('Helvetica').fontSize(10).text(journal.issueLine, 64, 92);

    doc.fillColor('#ffffff').font('Times-Bold').fontSize(44).text(journal.title, 64, 210, { width: 460 });
    doc.rect(64, 305, 110, 3).fill('#c9a24b');
    doc.fillColor('#dce4f5').font('Helvetica').fontSize(15).text(journal.subtitle, 64, 328, { width: 440, lineGap: 5 });

    doc.fillColor('#c9a24b').font('Helvetica-Bold').fontSize(11).text('PEER-REVIEWED DIGITAL EDITION', 64, 480);
    doc.fillColor('#cfd7ee').font('Helvetica').fontSize(10).text(
      `Includes ${journal.papers.length} Research Papers • View-Only Protected Reader Copy`,
      64,
      500
    );

    doc.fillColor('#ffffff').font('Times-Bold').fontSize(16).text('MAA AKSHARA PUBLICATIONS', 64, 710);
    doc.fillColor('#e5c878').font('Helvetica').fontSize(10).text('We bring author and reader together', 64, 732);

    // ── Page 2: Content / Index Page ─────────────────────────────────────────
    doc.addPage();
    doc.fillColor('#111827').font('Helvetica').fontSize(10).text(journal.issn, 54, 48);
    doc.text(journal.issueLine, 54, 48, { align: 'right', width: doc.page.width - 108 });

    doc.fillColor('#0b1b3a').font('Times-Bold').fontSize(28).text(journal.title, 54, 90, { align: 'center' });
    doc.fillColor('#334155').font('Times-Bold').fontSize(12).text(journal.subtitle, 72, 128, { align: 'center', width: doc.page.width - 144 });
    doc.moveTo(54, 165).lineTo(doc.page.width - 54, 165).lineWidth(1.5).stroke('#0b1b3a');

    doc.fillColor('#0b1b3a').font('Times-Bold').fontSize(15).text('CONTENT / INDEX', 54, 185, { align: 'center', underline: true });

    let y = 225;
    for (const p of journal.papers) {
      doc.fillColor('#0b1b3a').font('Helvetica-Bold').fontSize(10).text(`${p.no}.`, 54, y, { width: 22 });
      doc.fillColor('#14213d').font('Times-Bold').fontSize(10.5).text(p.title, 78, y, { width: 320 });
      doc.fillColor('#475569').font('Helvetica').fontSize(9.5).text(`Author(s): ${p.authors}`, 78, doc.y + 2, { width: 320 });
      doc.fillColor('#0b1b3a').font('Helvetica-Bold').fontSize(10).text(`pp. ${p.range}`, 420, y, { width: 120, align: 'right' });
      y = Math.max(y + 52, doc.y + 14);
      doc.moveTo(54, y - 6).lineTo(doc.page.width - 54, y - 6).lineWidth(0.5).stroke('#e2e8f0');
    }

    doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(8.5).text(
      'Note: Official publisher copy is managed via Maa Akshara Admin Panel. This PDF serves as a formatted demonstration issue inside the protected viewer.',
      54,
      760,
      { align: 'center', width: doc.page.width - 108 }
    );

    // ── Pages 3+: Individual Paper Previews ──────────────────────────────────
    for (const p of journal.papers) {
      doc.addPage();
      doc.fillColor('#64748b').font('Helvetica').fontSize(9).text(
        `${journal.title}  •  ${journal.issueLine}  •  Pages ${p.range}`,
        54,
        42
      );
      doc.moveTo(54, 58).lineTo(doc.page.width - 54, 58).lineWidth(1).stroke('#c9a24b');

      doc.fillColor('#c9a24b').font('Helvetica-Bold').fontSize(10).text(`RESEARCH PAPER ${p.no}`, 54, 86);
      doc.fillColor('#0b1b3a').font('Times-Bold').fontSize(20).text(p.title, 54, 108, { width: doc.page.width - 108, lineGap: 4 });

      doc.fillColor('#1d4ed8').font('Helvetica-Bold').fontSize(11).text(p.authors, 54, doc.y + 12, { width: doc.page.width - 108 });

      doc.moveTo(54, doc.y + 14).lineTo(doc.page.width - 54, doc.y + 14).lineWidth(0.5).stroke('#cbd5e1');

      const startBody = doc.y + 28;
      doc.fillColor('#0b1b3a').font('Helvetica-Bold').fontSize(10).text('ABSTRACT & EDITORIAL SUMMARY', 54, startBody);
      doc.fillColor('#1e293b').font('Times-Roman').fontSize(12).text(p.body, 54, doc.y + 8, {
        width: doc.page.width - 108,
        lineGap: 6,
        align: 'justify',
      });

      doc.moveDown(1.5);
      doc.fillColor('#0b1b3a').font('Helvetica-Bold').fontSize(10).text('1. INTRODUCTION');
      doc.fillColor('#334155').font('Times-Roman').fontSize(11.5).text(
        'This protected reader edition is streamed directly from Maa Akshara Publications private storage via a short-lived signed session token. Downloading, printing, copying, and redistribution are prohibited under copyright policy. Full production typesetting can be uploaded at any time from the Admin Panel without changing journal URLs or customer entitlements.',
        { width: doc.page.width - 108, lineGap: 5, align: 'justify' }
      );

      doc.moveDown(1.2);
      doc.fillColor('#0b1b3a').font('Helvetica-Bold').fontSize(10).text('2. KEY DISCUSSION POINTS');
      doc.fillColor('#334155').font('Times-Roman').fontSize(11.5).text(
        `• Contextual relevance of "${p.title}" within contemporary Indian higher education and scholarly publishing.\n` +
          `• Empirical implications documented by ${p.authors} across institutional stakeholders.\n` +
          `• Strategic recommendations for librarians, faculty members, policy makers, and academic administrators.\n` +
          `• Ethical and open-access compliance considerations aligned with national academic frameworks.`,
        { width: doc.page.width - 108, lineGap: 6 }
      );

      doc.moveDown(1.2);
      doc.fillColor('#0b1b3a').font('Helvetica-Bold').fontSize(10).text('3. CONCLUSION');
      doc.fillColor('#334155').font('Times-Roman').fontSize(11.5).text(
        'Replace this generated PDF with your final print-ready issue PDF inside Admin Panel → Journals → Edit → Upload Full PDF. All existing buyers, subscribers, and Table of Contents jump targets will immediately display the uploaded issue inside the watermarked view-only reader.',
        { width: doc.page.width - 108, lineGap: 5, align: 'justify' }
      );

      doc.fillColor('#94a3b8').font('Helvetica').fontSize(8.5).text(
        `© Maa Akshara Group of Publications  •  Protected View-Only Edition  •  Print Pages ${p.range}`,
        54,
        762,
        { align: 'center', width: doc.page.width - 108 }
      );
    }

    doc.end();
    stream.on('finish', () => resolve(outPath));
    stream.on('error', reject);
  });
}

async function run() {
  await fsp.mkdir(STORAGE_PATHS.privatePdfs, { recursive: true });
  for (const j of JOURNALS) {
    const out = await generateJournalPdf(j);
    console.log(`Generated: ${path.basename(out)}`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

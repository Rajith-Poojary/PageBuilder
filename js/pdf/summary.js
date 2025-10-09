// js/pdf/summary.js — compact, ASCII-only, stable spacing; no logo
export const SUMMARY_PDF_VERSION = '2025-10-04-ascii-clean';
const { jsPDF } = window.jspdf;

// A4 page and margins (points)
const PAGE = { w: 595.28, h: 841.89 };
const M = { L: 56, R: 56, T: 56, B: 56 };
const CW = PAGE.w - M.L - M.R;

/* ----------------- sanitizers ----------------- */
// Replace curly quotes, en/em dashes, NBSP, bullets, etc. with ASCII-safe chars
function ascii(text) {
  if (!text) return '';
  return String(text)
    .replace(/\u2018|\u2019|\u2032/g, "'")       // single quotes/primes → '
    .replace(/\u201C|\u201D|\u2033/g, '"')       // double quotes → "
    .replace(/\u2013|\u2014/g, '-')              // en/em dash → -
    .replace(/\u00A0/g, ' ')                     // nbsp → space
    .replace(/\u2022|\u25CF|\u25A0/g, '-')       // bullets → -
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');   // strip other non-ASCII
}

/* ----------------- tiny layout helpers ----------------- */
function needPage(doc, y, need = 22) { return y + need > PAGE.h - M.B; }
function nl(y, px) { return y + px; }
function rule(doc, y) {
  doc.setDrawColor(0); doc.setLineWidth(0.4);
  doc.line(M.L, y, PAGE.w - M.R, y);
  return y + 10;
}
function textBlock(doc, y, text, size = 10.5, bold = false) {
  const t = ascii(text);
  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.setFontSize(size); doc.setTextColor(0,0,0);
  const lines = doc.splitTextToSize(t, CW);
  for (const ln of lines) {
    if (needPage(doc, y, 16)) { doc.addPage(); y = M.T; }
    doc.text(ln, M.L, y);
    y = nl(y, 12);
  }
  return y;
}
function bulletLines(arr) {
  return (arr || []).filter(Boolean).map(x => `- ${ascii(x)}`);
}
function bullets(doc, y, arr) {
  for (const it of bulletLines(arr)) { y = textBlock(doc, y, it, 10.5, false); }
  return y;
}

/* ----------------- main ----------------- */
export async function buildSummaryPDF({
  type, personal, stipend, paid, company,
  /* logo ignored */ monthBullets, topicMeta, faqs, monthFee
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setLineHeightFactor(1.22);
  let y = M.T;

  // Header (no logo)
  y = textBlock(doc, y, company?.name || 'Company', 18, true);
  if (company?.tagline) y = textBlock(doc, y, company.tagline, 10.5, false);
  y = nl(y, 10);

  // Title + intro
  y = textBlock(doc, y, 'Internship Summary', 14, true);
  y = textBlock(
    doc,
    y,
    'This is what you will learn in the internship and do hands-on. You will also work with a real project under mentorship.',
    10.5
  );
  y = rule(doc, y);

  // Applicant
  y = textBlock(doc, y, 'Applicant Details', 12, true);
  y = bullets(doc, y, [
    `Name: ${personal?.firstName || ''} ${personal?.lastName || ''}`,
    `Email: ${personal?.email || '-'}`,
    `Phone: ${personal?.phone || '-'}`,
    `College: ${personal?.college || '-'}`,
    personal?.university ? `University: ${personal.university}` : null,
  ]);
  y = rule(doc, y);

  // Internship
  y = textBlock(doc, y, 'Internship Details', 12, true);
  const details = [`Type: ${String(type || '').toUpperCase()}`];
  if (type === 'stipend') {
    details.push(
      `Graduation Year: ${stipend?.year || '-'}`,
      `Duration (months): ${stipend?.months || '-'}`,
      stipend?.skills?.length ? `Skills: ${stipend.skills.join(', ')}` : null,
      stipend?.portfolio ? `Portfolio: ${stipend.portfolio}` : null,
      stipend?.github ? `GitHub: ${stipend.github}` : null,
      stipend?.linkedin ? `LinkedIn: ${stipend.linkedin}` : null,
      'Stipend: INR 9,000 - 12,000 per month (based on interview performance)'
    );
  } else if (type === 'paid') {
    details.push(
      `Topic/Domain: ${paid?.domain || '-'}`,
      `Duration (months): ${paid?.months || '-'}`,
      paid?.elig === 'yes'
        ? `Eligibility: Graduated (Year ${paid?.year || '-'})`
        : `Eligibility: Student (Sem ${paid?.semester || '-'}, Expected Year ${paid?.expectedYear || '-'})`,
      paid?.months && monthFee ? `Estimated Fee: INR ${(paid.months * monthFee).toLocaleString('en-IN')}` : null
    );
  }
  y = bullets(doc, y, details);
  y = rule(doc, y);

  // Monthly Plan — ONLY for paid
  if (type === 'paid' && Array.isArray(monthBullets) && monthBullets.length) {
    y = textBlock(doc, y, 'Monthly Learning Plan', 12, true);
    for (const { month, bullets: pts } of monthBullets) {
      y = textBlock(doc, y, `Month ${month}`, 10.5, true);
      y = bullets(doc, y, pts);
      y = nl(y, 4);
    }
    if (topicMeta?.liveProject) {
      y = textBlock(doc, y, 'Real Project Experience', 12, true);
      y = textBlock(doc, y, topicMeta.liveProject, 10.5, false);
    }
    y = rule(doc, y);
  }

  // FAQs (optional)
  if (Array.isArray(faqs) && faqs.length) {
    y = textBlock(doc, y, 'FAQs', 12, true);
    for (const { q, a } of faqs) {
      y = textBlock(doc, y, `Q: ${q}`, 10.5, true);
      y = textBlock(doc, y, `A: ${a}`, 10.5, false);
      y = nl(y, 2);
    }
    y = rule(doc, y);
  }

  // Company & Support
  y = textBlock(doc, y, 'Company & Support', 12, true);
  y = bullets(doc, y, [
    company?.address ? `Address: ${company.address}` : null,
    company?.support_email ? `Email: ${company.support_email}` : null,
    company?.support_phone ? `Phone: ${company.support_phone}` : null,
  ]);

  return doc.output('blob');
}

export const MONTH_FEE = 3000;

// Where PDFs live; you can just replace files in /assets/plans/<topic>/<topic>_<months>m.pdf
export function planPdfUrl(topicId, months){
  return `assets/plans/${topicId}/${topicId}_${months}m.pdf`;
}

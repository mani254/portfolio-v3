export function formatMonthYear(dateStr?: string): string {
  if (!dateStr) return 'Present';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${month}.${year}`;
}

export function calculateDuration(
  startDateStr: string,
  endDateStr?: string,
): string {
  const start = new Date(startDateStr);
  const end = endDateStr ? new Date(endDateStr) : new Date();

  if (isNaN(start.getTime())) return '';

  let months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    1;
  if (months <= 0) months = 1;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} yr${years > 1 ? 's' : ''}`);
  if (remainingMonths > 0) {
    parts.push(`${remainingMonths} mo${remainingMonths > 1 ? 's' : ''}`);
  }

  return parts.join(' ') || '1 mo';
}

export interface LexicalNodeLike {
  type?: string;
  text?: string;
  children?: LexicalNodeLike[];
}

export interface LexicalRichTextLike {
  root?: {
    children?: LexicalNodeLike[];
  };
}

function extractLexicalText(node?: LexicalNodeLike): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.children)) return '';
  return node.children.map(extractLexicalText).join('');
}

export function parseExperienceDescription(
  description?: LexicalRichTextLike | null,
) {
  const children = description?.root?.children;
  if (!children || !Array.isArray(children)) {
    return { summary: null as string | null, bullets: [] as string[] };
  }

  let summary: string | null = null;
  const bullets: string[] = [];

  for (const node of children) {
    if (node.type === 'list' && Array.isArray(node.children)) {
      for (const item of node.children) {
        const text = extractLexicalText(item).trim();
        if (
          text &&
          text.toLowerCase() !== 'key contributions:' &&
          text.toLowerCase() !== 'key contributions'
        ) {
          bullets.push(text);
        }
      }
      continue;
    }

    const text = extractLexicalText(node).trim();
    if (!text) continue;

    const lower = text.toLowerCase();
    if (lower === 'key contributions:' || lower === 'key contributions') {
      continue;
    }

    if (!summary) {
      summary = text;
    } else {
      bullets.push(text);
    }
  }

  return { summary, bullets };
}

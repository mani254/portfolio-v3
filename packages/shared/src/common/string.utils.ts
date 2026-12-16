/**
 * Converts any text string into a URL- and database-safe slug.
 * E.g., "Vintage Cars #1!" -> "vintage-cars-1"
 */
export function generateSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Escapes special regular expression characters so user search input can be safely
 * compiled into a RegExp without ReDoS or SyntaxError crashes.
 */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Escapes HTML special characters to prevent HTML/script injection in email templates.
 */
export function escapeHtml(value: string | undefined | null, fallback = ''): string {
  if (!value) return fallback;
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates that a redirect target is a safe, same-origin relative path
 * (starts with "/" and not "//" or "/\" and contains no protocol).
 */
export function isSafeRelativeRedirect(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('/')) return false;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return false;
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    if (code <= 31 || code === 127) return false;
  }
  return true;
}

/**
 * Returns a safe redirect target or the fallback path ("/").
 */
export function sanitizeRedirectPath(
  url: string | null | undefined,
  fallback = '/',
): string {
  return isSafeRelativeRedirect(url) ? url!.trim() : fallback;
}

/**
 * Validates that a string is an http:// or https:// URL.
 */
export function isValidHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

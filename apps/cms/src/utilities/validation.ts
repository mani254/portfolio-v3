import type { Validate } from 'payload'

/**
 * Validates that an optional/required URL field uses http:// or https://
 * (blocks javascript:, data:, vbscript:, and malformed URLs).
 */
export const validateHttpUrl: Validate<string | null | undefined> = (value) => {
  if (!value || value.trim() === '') return true
  try {
    const parsed = new URL(value.trim())
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'URL must begin with http:// or https://'
    }
    return true
  } catch {
    return 'Please enter a valid URL (e.g. https://example.com)'
  }
}

/**
 * Validates a VideoBlock URL or bare provider Video ID (YouTube 11-char ID,
 * Vimeo numeric ID, Cloudflare Stream 16-64 hex ID, or http(s) URL).
 */
export const validateVideoUrl: Validate<string | null | undefined> = (value) => {
  if (!value || value.trim() === '') return true
  const trimmed = value.trim()
  if (/^[a-zA-Z0-9_-]{8,64}$/.test(trimmed)) {
    return true
  }
  return validateHttpUrl(trimmed, {} as Parameters<Validate<string | null | undefined>>[1])
}

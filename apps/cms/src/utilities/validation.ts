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

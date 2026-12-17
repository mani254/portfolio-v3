import type { CollectionBeforeChangeHook } from 'payload'
import { calculateReadingTime } from '@/utilities/readingTime'

/**
 * Computes estimated reading time in minutes based on total calculated word count.
 */
export const calculateArticleReadingTime: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) => {
  if (!data) return data

  if (!('wordCount' in data) && typeof originalDoc?.readingTime === 'number') {
    return data
  }

  const words =
    typeof data.wordCount === 'number'
      ? data.wordCount
      : typeof originalDoc?.wordCount === 'number'
        ? originalDoc.wordCount
        : 0

  data.readingTime = calculateReadingTime(words, 200)

  return data
}

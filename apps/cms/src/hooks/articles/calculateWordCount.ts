import type { CollectionBeforeChangeHook } from 'payload'
import { extractTextFromSections } from '@/utilities/contentExtraction'
import { calculateWordCount } from '@/utilities/wordCount'

/**
 * Computes the total word count from the article's sections and description, strictly excluding code blocks.
 * Falls back to `originalDoc` for omitted fields during partial updates.
 */
export const calculateArticleWordCount: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) => {
  if (!data) return data

  const hasSections = 'sections' in data
  const hasDescription = 'description' in data

  if (!hasSections && !hasDescription && typeof originalDoc?.wordCount === 'number') {
    return data
  }

  const sections = hasSections ? data.sections : originalDoc?.sections
  const description = hasDescription ? data.description : originalDoc?.description

  const bodyText = extractTextFromSections(sections, { excludeCode: true })
  const descText = typeof description === 'string' ? description : ''
  const fullText = `${descText} ${bodyText}`.trim()

  data.wordCount = calculateWordCount(fullText)
  return data
}

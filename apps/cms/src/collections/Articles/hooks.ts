import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import {
  generateArticleSlug,
  validateArticleSectionsAndCover,
  calculateArticleWordCount,
  calculateArticleReadingTime,
  generateCoursePageNumber,
  handleArticlePublishing,
} from '@/hooks/articles'

function extractRelationId(val: unknown): string | number | undefined {
  if (typeof val === 'object' && val !== null && 'id' in val) {
    return (val as { id: string | number }).id
  }
  if (typeof val === 'string' || typeof val === 'number') {
    return val
  }
  return undefined
}

export const articlesHooks: CollectionConfig['hooks'] = {
  beforeValidate: [
    // 1. Author role security guard: enforce ownership & editorial publishing workflow
    async ({ data, req, operation }) => {
      if (!data) return data
      const user = req.user

      if (user && user.role === 'author') {
        const userAuthorId = extractRelationId(user.authorProfile)

        if (!userAuthorId) {
          throw new APIError(
            'Your account is not linked to an Author profile. Contact an administrator before creating or editing articles.',
            403,
            undefined,
            true,
          )
        }

        const incomingAuthorId = extractRelationId(data.author)

        if (operation === 'create') {
          data.author = userAuthorId
        } else if (
          operation === 'update' &&
          incomingAuthorId !== undefined &&
          String(incomingAuthorId) !== String(userAuthorId)
        ) {
          throw new APIError(
            'Authors are not permitted to transfer article ownership to another author.',
            403,
            undefined,
            true,
          )
        }

        // Prevent author from publishing or pushing live edits directly
        if (data._status === 'published') {
          throw new APIError(
            'Authors cannot publish articles directly. Please submit for editorial review as a draft.',
            403,
            undefined,
            true,
          )
        }
      }

      return data
    },

    // 2. Validate sections anchorIds and cover image 16:9 ratio
    validateArticleSectionsAndCover,

    // 3. Generate unique slug
    generateArticleSlug,
  ],

  beforeChange: [
    // 1. Calculate word count from readable sections
    calculateArticleWordCount,

    // 2. Calculate reading time (200 wpm)
    calculateArticleReadingTime,

    // 3. Assign concurrency-safe course lesson sequence if publishing
    generateCoursePageNumber,

    // 4. Manage publishedAt and lastContentUpdatedAt
    handleArticlePublishing,
  ],
}

import type { CollectionConfig } from 'payload'
import { generateUniqueSlug } from '@/utilities/slug'
import { assertCourseNotReferenced } from '@/utilities/referentialIntegrity'

export const coursesHooks: CollectionConfig['hooks'] = {
  beforeValidate: [
    async ({ data, req, operation, originalDoc }) => {
      if (!data) return data

      const sourceTitle = data.title || originalDoc?.title
      if (
        sourceTitle &&
        (!data.slug ||
          operation === 'create' ||
          (data.slug && data.slug !== originalDoc?.slug))
      ) {
        data.slug = await generateUniqueSlug({
          collection: 'courses',
          payload: req.payload,
          slug: data.slug || sourceTitle,
          docId: originalDoc?.id,
        })
      }

      // Initialize lessonSequence to 0 if undefined
      if (typeof data.lessonSequence !== 'number') {
        data.lessonSequence = 0
      }

      return data
    },
  ],
  beforeDelete: [
    async ({ req, id }) => {
      await assertCourseNotReferenced(req, id)
    },
  ],
}


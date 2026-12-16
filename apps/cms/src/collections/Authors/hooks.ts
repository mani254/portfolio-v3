import type { CollectionConfig } from 'payload'
import { generateUniqueSlug } from '@/utilities/slug'
import { assertAuthorNotReferenced } from '@/utilities/referentialIntegrity'

export const authorsHooks: CollectionConfig['hooks'] = {
  beforeValidate: [
    async ({ data, req, operation, originalDoc }) => {
      if (!data) return data

      const sourceName = data.name || originalDoc?.name
      if (
        sourceName &&
        (!data.slug ||
          operation === 'create' ||
          (data.slug && data.slug !== originalDoc?.slug))
      ) {
        data.slug = await generateUniqueSlug({
          collection: 'authors',
          payload: req.payload,
          slug: data.slug || sourceName,
          docId: originalDoc?.id,
        })
      }
      return data
    },
  ],
  beforeDelete: [
    async ({ req, id }) => {
      await assertAuthorNotReferenced(req, id)
    },
  ],
}


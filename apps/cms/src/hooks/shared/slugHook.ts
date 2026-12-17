import type { CollectionBeforeValidateHook, CollectionSlug } from 'payload'
import { generateUniqueSlug } from '../../utilities/slug.ts'

/**
 * Creates a reusable `beforeValidate` hook that generates a unique slug on
 * creation, when `slug` is explicitly cleared on update, or when `slug` is modified.
 * Never overwrites an existing slug during partial updates that omit `slug`.
 */
export function createSlugBeforeValidateHook(
  collection: CollectionSlug,
  sourceField: 'title' | 'name' = 'title',
): CollectionBeforeValidateHook {
  return async ({ data, req, operation, originalDoc }) => {
    if (!data) return data

    const sourceValue =
      (data[sourceField] as string | undefined) ||
      (originalDoc?.[sourceField] as string | undefined)
    const hasSlugField = 'slug' in data
    const incomingSlug = data.slug as string | undefined
    const existingSlug = originalDoc?.slug as string | undefined

    const shouldGenerate =
      Boolean(sourceValue) &&
      ((operation === 'create' && !incomingSlug) ||
        !existingSlug ||
        (hasSlugField && !incomingSlug) ||
        (hasSlugField && Boolean(incomingSlug) && incomingSlug !== existingSlug))

    if (shouldGenerate && sourceValue) {
      data.slug = await generateUniqueSlug({
        collection,
        payload: req.payload,
        req,
        slug: incomingSlug || sourceValue,
        docId: originalDoc?.id,
      })
    }

    return data
  }
}

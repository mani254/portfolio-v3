import crypto from 'node:crypto'
import type { CollectionSlug, Payload, PayloadRequest } from 'payload'

/**
 * Normalizes a raw string into a clean, URL-safe slug.
 */
export const formatSlug = (val: string): string => {
  if (!val) return ''

  return val
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

interface GenerateUniqueSlugArgs {
  collection: CollectionSlug
  payload: Payload
  req?: PayloadRequest
  slug: string
  docId?: string | number
}

const MAX_COLLISION_ATTEMPTS = 50

/**
 * Checks for slug collisions in a collection and appends a deterministic suffix (-2, -3, etc.)
 * until a unique slug is guaranteed (bounded to avoid unbounded N+1 loops).
 */
export const generateUniqueSlug = async ({
  collection,
  payload,
  req,
  slug,
  docId,
}: GenerateUniqueSlugArgs): Promise<string> => {
  const baseSlug = formatSlug(slug) || 'item'

  let currentSlug = baseSlug
  let counter = 1

  while (counter <= MAX_COLLISION_ATTEMPTS) {
    const existing = await payload.find({
      collection,
      req,
      where: {
        and: [
          {
            slug: {
              equals: currentSlug,
            },
          },
          ...(docId
            ? [
                {
                  id: {
                    not_equals: docId,
                  },
                },
              ]
            : []),
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existing.docs.length === 0) {
      return currentSlug
    }

    counter += 1
    currentSlug = `${baseSlug}-${counter}`
  }

  return `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`
}

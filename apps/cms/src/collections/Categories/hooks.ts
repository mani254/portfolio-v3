import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { createSlugBeforeValidateHook } from '../../hooks/shared/slugHook.ts'
import { extractRelationId } from '../../utilities/relations.ts'
import { assertCategoryNotReferenced } from '../../utilities/referentialIntegrity.ts'

const MAX_ANCESTOR_DEPTH = 50
const slugHook = createSlugBeforeValidateHook('categories', 'name')

export const categoriesHooks: CollectionConfig['hooks'] = {
  beforeValidate: [
    async (args) => {
      const data = (await slugHook(args)) ?? args.data
      if (!data) return data

      const { req, originalDoc } = args
      const docId = originalDoc?.id || (data as { id?: string | number })?.id
      const parentId = extractRelationId(data.parent)

      if (docId && parentId) {
        if (String(docId) === String(parentId)) {
          throw new APIError(
            'A category cannot designate itself as its own parent category.',
            400,
            undefined,
            true,
          )
        }

        let currentAncestorId: string | number | undefined = parentId
        const visitedAncestors = new Set<string>([String(docId)])
        let depth = 0

        while (currentAncestorId && depth < MAX_ANCESTOR_DEPTH) {
          depth += 1
          const ancestorStr = String(currentAncestorId)
          if (visitedAncestors.has(ancestorStr)) {
            throw new APIError(
              'Circular hierarchy detected: a category cannot have one of its descendants as its parent.',
              400,
              undefined,
              true,
            )
          }
          visitedAncestors.add(ancestorStr)

          try {
            const ancestorDoc = await req.payload.findByID({
              collection: 'categories',
              id: currentAncestorId,
              depth: 0,
              req,
              overrideAccess: true,
            })

            currentAncestorId = extractRelationId(ancestorDoc?.parent)
          } catch (err: unknown) {
            const status = (err as { status?: number })?.status
            if (status === 404) {
              break
            }
            throw err
          }
        }
      }

      return data
    },
  ],
  beforeDelete: [
    async ({ req, id }) => {
      await assertCategoryNotReferenced(req, id)
    },
  ],
}

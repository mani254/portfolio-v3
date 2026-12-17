import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { createSlugBeforeValidateHook } from '../../hooks/shared/slugHook.ts'
import { extractRelationId } from '../../utilities/relations.ts'
import { assertCourseNotReferenced } from '../../utilities/referentialIntegrity.ts'

const slugHook = createSlugBeforeValidateHook('courses', 'title')

export const coursesHooks: CollectionConfig['hooks'] = {
  beforeValidate: [
    async ({ data, req, operation }) => {
      if (!data) return data
      const user = req.user

      if (user && user.role === 'author') {
        const userAuthorId = extractRelationId(user.authorProfile)
        if (!userAuthorId) {
          throw new APIError(
            'Your account is not linked to an Author profile. Contact an administrator before creating or editing courses.',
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
            'Authors are not permitted to transfer course ownership to another author.',
            403,
            undefined,
            true,
          )
        }

        if (data._status === 'published') {
          throw new APIError(
            'Authors cannot publish courses directly. Please submit for editorial review as a draft.',
            403,
            undefined,
            true,
          )
        }
      }

      if (operation === 'create' && typeof data.lessonSequence !== 'number') {
        data.lessonSequence = 0
      }

      return data
    },
    slugHook,
  ],
  beforeDelete: [
    async ({ req, id }) => {
      await assertCourseNotReferenced(req, id)
    },
  ],
}

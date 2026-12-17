import type { CollectionConfig } from 'payload'
import { createSlugBeforeValidateHook } from '../../hooks/shared/slugHook.ts'
import { assertTagNotReferenced } from '../../utilities/referentialIntegrity.ts'

export const tagsHooks: CollectionConfig['hooks'] = {
  beforeValidate: [createSlugBeforeValidateHook('tags', 'name')],
  beforeDelete: [
    async ({ req, id }) => {
      await assertTagNotReferenced(req, id)
    },
  ],
}

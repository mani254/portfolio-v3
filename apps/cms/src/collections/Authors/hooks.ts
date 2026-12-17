import type { CollectionConfig } from 'payload'
import { createSlugBeforeValidateHook } from '../../hooks/shared/slugHook.ts'
import { assertAuthorNotReferenced } from '../../utilities/referentialIntegrity.ts'

export const authorsHooks: CollectionConfig['hooks'] = {
  beforeValidate: [createSlugBeforeValidateHook('authors', 'name')],
  beforeDelete: [
    async ({ req, id }) => {
      await assertAuthorNotReferenced(req, id)
    },
  ],
}

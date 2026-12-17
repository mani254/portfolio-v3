import type { CollectionConfig, Payload, PayloadRequest } from 'payload'
import { APIError } from 'payload'

async function assertOtherActiveAdminExists(
  payload: Payload,
  req: PayloadRequest,
  targetUserId: string | number,
  actionLabel: string,
): Promise<void> {
  const activeAdmins = await payload.find({
    collection: 'users',
    req,
    where: {
      and: [
        { role: { equals: 'admin' } },
        { isActive: { not_equals: false } },
      ],
    },
    limit: 2,
    depth: 0,
    overrideAccess: true,
  })

  const hasAnotherActiveAdmin = activeAdmins.docs.some(
    (doc) => String(doc.id) !== String(targetUserId),
  )

  if (!hasAnotherActiveAdmin) {
    throw new APIError(
      `Cannot ${actionLabel} the sole remaining active administrator account.`,
      400,
      undefined,
      true,
    )
  }
}

/**
 * Collection-specific lifecycle hooks for Users.
 */
export const usersHooks: CollectionConfig['hooks'] = {
  beforeLogin: [
    async ({ user }) => {
      if (user?.isActive === false) {
        throw new APIError(
          'Your account has been deactivated. Please contact an administrator.',
          403,
          undefined,
          true,
        )
      }
      return user
    },
  ],
  beforeChange: [
    async ({ data, req, operation, originalDoc }) => {
      if (operation === 'update' && originalDoc) {
        const wasActiveAdmin =
          originalDoc.role === 'admin' && originalDoc.isActive !== false
        const isDeactivating = data?.isActive === false
        const isDemoting = Boolean(data?.role && data.role !== 'admin')

        if (wasActiveAdmin && (isDeactivating || isDemoting)) {
          await assertOtherActiveAdminExists(
            req.payload,
            req,
            originalDoc.id,
            isDeactivating ? 'deactivate' : 'demote',
          )
        }
      }
      return data
    },
  ],
  beforeDelete: [
    async ({ req, id }) => {
      const target = await req.payload
        .findByID({
          collection: 'users',
          id,
          req,
          depth: 0,
          overrideAccess: true,
        })
        .catch(() => null)

      if (target && target.role === 'admin' && target.isActive !== false) {
        await assertOtherActiveAdminExists(req.payload, req, id, 'delete')
      }
    },
  ],
}

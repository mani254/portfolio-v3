import type { Access, Where } from 'payload'

/**
 * Access function permitting active administrators full access, or active users access to their own record.
 */
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user || user.isActive === false) {
    return false
  }

  if (user.role === 'admin') {
    return true
  }

  return {
    id: {
      equals: user.id,
    },
  } satisfies Where
}

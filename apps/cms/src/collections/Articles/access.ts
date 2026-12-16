import type { Access, FieldAccess, Where } from 'payload'
import { publishedOnly } from '@/access/publishedOnly'
import { isAuthor } from '@/access/isAuthor'
import { isEditor } from '@/access/isEditor'

export const articlesAccess = {
  read: publishedOnly,
  create: isAuthor,
  update: ({ req: { user } }) => {
    if (!user || user.isActive === false) return false
    if (user.role === 'admin' || user.role === 'editor') return true

    const authorProfileId =
      typeof user.authorProfile === 'object' && user.authorProfile !== null
        ? (user.authorProfile as { id: string | number }).id
        : user.authorProfile

    if (authorProfileId) {
      const authorCondition: Where = {
        author: {
          equals: authorProfileId,
        },
      }
      const draftCondition: Where = {
        _status: {
          not_equals: 'published',
        },
      }
      const query: Where = {
        and: [authorCondition, draftCondition],
      }
      return query
    }
    return false
  },
  delete: isEditor,
} satisfies { [key: string]: Access }

/**
 * Ensures only active Administrators and Editors can change the publication status or publish directly.
 */
export const publishFieldAccess: FieldAccess = ({ req: { user } }) => {
  return Boolean(
    user &&
      user.isActive !== false &&
      (user.role === 'admin' || user.role === 'editor'),
  )
}

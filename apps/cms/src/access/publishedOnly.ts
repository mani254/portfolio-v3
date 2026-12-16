import type { Access, Where } from 'payload'

/**
 * Access control function restricting read queries to published content for public visitors.
 * - Active Administrators and Editors can read all content (including drafts and archived records).
 * - Active Authors can read all published content plus their own drafts.
 * - Unauthenticated / Public / Deactivated visitors can ONLY read published content.
 */
export const publishedOnly: Access = ({ req: { user } }) => {
  const activeUser = user && user.isActive !== false ? user : null

  if (activeUser?.role === 'admin' || activeUser?.role === 'editor') {
    return true
  }

  const authorProfileId =
    typeof activeUser?.authorProfile === 'object' && activeUser?.authorProfile !== null
      ? (activeUser.authorProfile as { id: string | number }).id
      : activeUser?.authorProfile

  if (authorProfileId) {
    const publishedCondition: Where = {
      _status: {
        equals: 'published',
      },
    }
    const authorCondition: Where = {
      author: {
        equals: authorProfileId,
      },
    }
    const query: Where = {
      or: [publishedCondition, authorCondition],
    }
    return query
  }

  const query: Where = {
    _status: {
      equals: 'published',
    },
  }
  return query
}

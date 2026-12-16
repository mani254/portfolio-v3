import type { Access } from 'payload'
import { anyone } from '@/access/anyone'
import { isEditor } from '@/access/isEditor'

export const authorsAccess = {
  read: anyone,
  create: isEditor,
  update: ({ req: { user } }) => {
    if (!user || user.isActive === false) return false
    if (user.role === 'admin' || user.role === 'editor') return true
    return {
      linkedUser: {
        equals: user.id,
      },
    }
  },
  delete: isEditor,
} satisfies { [key: string]: Access }

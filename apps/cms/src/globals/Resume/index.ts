import type { GlobalConfig } from 'payload'
import { anyone } from '@/access/anyone'
import { isAdmin } from '@/access/isAdmin'

export const Resume: GlobalConfig = {
  slug: 'resume',
  label: 'Resume',
  admin: {
    group: 'Portfolio',
  },
  access: {
    read: anyone,
    update: isAdmin,
  },
  fields: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'My Resume',
    },
    {
      name: 'resumePdf',
      label: 'Resume PDF',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Upload a PDF resume file (stored via Media library / Cloudflare R2).',
      },
    },
  ],
}

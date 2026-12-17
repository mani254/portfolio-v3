import type { Field } from 'payload'
import { validateHttpUrl } from '@/utilities/validation'

/**
 * Reusable social links field for Authors, SiteSettings, and Footers.
 */
export const socialLinksField: Field = {
  name: 'socialLinks',
  label: 'Social Media Links',
  type: 'array',
  admin: {
    description: 'Profiles on social platforms (GitHub, Twitter/X, LinkedIn, YouTube, etc.)',
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'platform',
          label: 'Platform',
          type: 'select',
          required: true,
          defaultValue: 'website',
          options: [
            { label: 'GitHub', value: 'github' },
            { label: 'Twitter / X', value: 'twitter' },
            { label: 'LinkedIn', value: 'linkedin' },
            { label: 'YouTube', value: 'youtube' },
            { label: 'Personal Website', value: 'website' },
            { label: 'Discord', value: 'discord' },
            { label: 'Twitch', value: 'twitch' },
            { label: 'Other', value: 'other' },
          ],
          admin: {
            width: '30%',
          },
        },
        {
          name: 'url',
          label: 'Profile URL',
          type: 'text',
          required: true,
          validate: validateHttpUrl,
          admin: {
            width: '45%',
          },
        },
        {
          name: 'label',
          label: 'Display Label',
          type: 'text',
          admin: {
            width: '25%',
            placeholder: 'e.g. @username',
          },
        },
      ],
    },
  ],
}


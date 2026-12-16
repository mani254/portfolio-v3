import type { CollectionConfig } from 'payload'
import { portfolioAccess } from '@/access/portfolioAccess'
import { assertTechnologyNotReferenced } from '@/utilities/referentialIntegrity'

export const Technologies: CollectionConfig = {
  slug: 'technologies',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'isBlack', 'updatedAt'],
    group: 'Portfolio',
  },
  access: portfolioAccess,
  hooks: {
    beforeDelete: [
      async ({ req, id }) => {
        await assertTechnologyNotReferenced(req, id)
      },
    ],
  },
  fields: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      required: true,
      admin: {
        description: 'The name of the tool, language, or framework.',
      },
    },
    {
      name: 'image',
      label: 'Image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      index: true,
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      admin: {
        description: 'A small description of this technology.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          label: 'Category',
          type: 'select',
          options: [
            { label: 'Languages', value: 'Languages' },
            { label: 'Frameworks & Libraries', value: 'Frameworks & Libraries' },
            { label: 'Databases & Tools', value: 'Databases & Tools' },
            { label: 'Other', value: 'Other' },
          ],
          admin: {
            width: '60%',
            description: 'The category of this technology.',
          },
        },
        {
          name: 'isBlack',
          label: 'Is Black / Needs Invert?',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            width: '40%',
            description: 'If true, this logo will be inverted in dark mode.',
          },
        },
      ],
    },
  ],
  timestamps: true,
}

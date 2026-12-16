import type { CollectionConfig } from 'payload'
import { portfolioAccess } from '@/access/portfolioAccess'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { generateUniqueSlug } from '@/utilities/slug'
import { validateHttpUrl } from '@/utilities/validation'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'priority', 'startDate', 'endDate', 'updatedAt'],
    group: 'Portfolio',
  },
  access: portfolioAccess,
  hooks: {
    beforeValidate: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data) return data
        const sourceTitle = data.title || originalDoc?.title
        if (
          sourceTitle &&
          (!data.slug ||
            operation === 'create' ||
            (data.slug && data.slug !== originalDoc?.slug))
        ) {
          data.slug = await generateUniqueSlug({
            collection: 'projects',
            payload: req.payload,
            slug: data.slug || sourceTitle,
            docId: originalDoc?.id,
          })
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Project Overview',
          fields: [
            {
              name: 'title',
              label: 'Title',
              type: 'text',
              required: true,
              admin: {
                description: 'The name of the project.',
              },
            },
            slugField({ fieldToUse: 'title' }),
            {
              type: 'row',
              fields: [
                {
                  name: 'priority',
                  label: 'Display Priority / Order',
                  type: 'number',
                  min: 1,
                  defaultValue: 10,
                  admin: {
                    width: '34%',
                    description: 'Lower numbers appear first (1 = top).',
                  },
                },
                {
                  name: 'startDate',
                  label: 'Start Date',
                  type: 'date',
                  admin: {
                    width: '33%',
                    date: { pickerAppearance: 'dayOnly', displayFormat: 'yyyy-MM-dd' },
                  },
                },
                {
                  name: 'endDate',
                  label: 'End Date',
                  type: 'date',
                  admin: {
                    width: '33%',
                    date: { pickerAppearance: 'dayOnly', displayFormat: 'yyyy-MM-dd' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'liveUrl',
                  label: 'Project Live URL',
                  type: 'text',
                  validate: validateHttpUrl,
                  admin: {
                    width: '50%',
                    placeholder: 'https://...',
                  },
                },
                {
                  name: 'githubUrl',
                  label: 'GitHub Repository Link',
                  type: 'text',
                  validate: validateHttpUrl,
                  admin: {
                    width: '50%',
                    placeholder: 'https://github.com/...',
                  },
                },
              ],
            },
            {
              name: 'overview',
              label: 'Overview',
              type: 'textarea',
              admin: {
                description: 'Short summary of the project.',
              },
            },
            {
              name: 'toolsAndLanguages',
              label: 'Tools and Languages',
              type: 'relationship',
              relationTo: 'technologies',
              hasMany: true,
              index: true,
              admin: {
                description: 'Referenced technologies used in this project.',
              },
            },
          ],
        },
        {
          label: 'Media',
          fields: [
            {
              name: 'mainImage',
              label: 'Main Image',
              type: 'upload',
              relationTo: 'media',
              required: true,
              index: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'additionalImage1',
                  label: 'Additional Image 1',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%' },
                },
                {
                  name: 'additionalImage2',
                  label: 'Additional Image 2',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
        {
          label: 'Details & Architecture',
          fields: [
            {
              name: 'description',
              label: 'Description',
              type: 'richText',
              admin: {
                description: 'Detailed project breakdown and architecture.',
              },
            },
            {
              name: 'roleDescription',
              label: 'Role Description',
              type: 'richText',
              admin: {
                description: 'Developer role and responsibilities in the project.',
              },
            },
            {
              name: 'keyFeatures',
              label: 'Key Features (FAQ Style)',
              type: 'array',
              fields: [
                {
                  name: 'question',
                  label: 'Feature / Question',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'answer',
                  label: 'Answer / Details',
                  type: 'richText',
                },
              ],
            },
            {
              name: 'challengesAndLearnings',
              label: 'Challenges & Learnings',
              type: 'array',
              fields: [
                {
                  name: 'question',
                  label: 'Challenge',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'answer',
                  label: 'Learning / Details',
                  type: 'richText',
                },
              ],
            },
            {
              name: 'techStackDetails',
              label: 'Tech Stack Details',
              type: 'array',
              fields: [
                {
                  name: 'title',
                  label: 'Technology Name',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'description',
                  label: 'Usage Description',
                  type: 'textarea',
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            seoField({
              name: 'seo',
              label: 'Project SEO',
            }),
          ],
        },
      ],
    },
  ],
  timestamps: true,
}

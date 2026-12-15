import type { CollectionConfig } from 'payload'
import { portfolioAccess } from '@/access/portfolioAccess'

export const Education: CollectionConfig = {
  slug: 'education',
  admin: {
    useAsTitle: 'university',
    defaultColumns: ['university', 'course', 'stream', 'startDate', 'endDate'],
    group: 'Portfolio',
  },
  access: portfolioAccess,
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'university',
          label: 'University / Institution',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'course',
          label: 'Course / Degree',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'stream',
          label: 'Stream / Major',
          type: 'text',
          admin: { width: '50%' },
        },
        {
          name: 'percentage',
          label: 'Percentage / CGPA',
          type: 'text',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'iconImage',
      label: 'Icon Image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          label: 'Start Date',
          type: 'date',
          required: true,
          admin: {
            width: '50%',
            date: { pickerAppearance: 'dayOnly', displayFormat: 'yyyy-MM-dd' },
          },
        },
        {
          name: 'endDate',
          label: 'End Date',
          type: 'date',
          admin: {
            width: '50%',
            description: 'Leave blank if currently pursuing.',
            date: { pickerAppearance: 'dayOnly', displayFormat: 'yyyy-MM-dd' },
          },
        },
      ],
    },
    {
      name: 'description',
      label: 'Description',
      type: 'richText',
      admin: {
        description: 'Additional details about the education.',
      },
    },
  ],
  timestamps: true,
}

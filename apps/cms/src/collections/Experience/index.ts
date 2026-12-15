import type { CollectionConfig } from 'payload'
import { portfolioAccess } from '@/access/portfolioAccess'

export const Experience: CollectionConfig = {
  slug: 'experience',
  admin: {
    useAsTitle: 'companyName',
    defaultColumns: ['companyName', 'designation', 'employmentType', 'startDate', 'endDate'],
    group: 'Portfolio',
  },
  access: portfolioAccess,
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'companyName',
          label: 'Company Name',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'designation',
          label: 'Designation / Role',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'logo',
      label: 'Company Logo',
      type: 'upload',
      relationTo: 'media',
      required: true,
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'location',
          label: 'Location',
          type: 'text',
          required: true,
          admin: {
            width: '50%',
            description: 'City, State or Remote',
          },
        },
        {
          name: 'employmentType',
          label: 'Employment Type',
          type: 'select',
          options: [
            { label: 'Full-time', value: 'Full-time' },
            { label: 'Part-time', value: 'Part-time' },
            { label: 'Contract', value: 'Contract' },
            { label: 'Freelance', value: 'Freelance' },
            { label: 'Internship', value: 'Internship' },
          ],
          admin: { width: '50%' },
        },
      ],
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
            description: 'Leave blank if currently working here.',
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
        description: 'Responsibilities and achievements.',
      },
    },
  ],
  timestamps: true,
}

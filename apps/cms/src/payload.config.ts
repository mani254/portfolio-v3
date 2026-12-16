import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import dotenv from 'dotenv'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

// Core Blog & Editorial Collections (Unchanged from tech-blogs)
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Authors } from './collections/Authors'
import { Categories } from './collections/Categories'
import { Tags } from './collections/Tags'
import { Courses } from './collections/Courses'
import { Articles } from './collections/Articles'

// Portfolio Collections
import { Projects } from './collections/Projects'
import { Technologies } from './collections/Technologies'
import { Experience } from './collections/Experience'
import { Education } from './collections/Education'

// Globals
import { SiteSettings } from './globals/SiteSettings'
import { Resume } from './globals/Resume'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Load single root .env (e.g. during CLI generate:types or standalone dev)
dotenv.config({ path: path.resolve(dirname, '../../../.env') })

const rawAccountId = (process.env.CLOUDFLARE_R2_ACCOUNT_ID || '')
  .replace(/^https?:\/\//, '')
  .replace(/\.r2\.cloudflarestorage\.com.*$/, '')

const r2Endpoint =
  process.env.CLOUDFLARE_R2_ENDPOINT ||
  (rawAccountId
    ? `https://${rawAccountId}.r2.cloudflarestorage.com`
    : undefined)

const r2PublicDomain =
  process.env.CLOUDFLARE_R2_PUBLIC_DOMAIN ||
  process.env.CLOUDFLARE_R2_PUBLIC_URL

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173']

const serverURL =
  process.env.CMS_PUBLIC_URL ||
  process.env.NEXT_PUBLIC_CMS_URL ||
  'http://localhost:3001'

const resolvedPayloadSecret = process.env.PAYLOAD_SECRET?.trim()
if (!resolvedPayloadSecret && process.env.NODE_ENV === 'production') {
  throw new Error('[CMS] PAYLOAD_SECRET is required in production.')
}

export default buildConfig({
  serverURL,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  cors: corsOrigins,
  csrf: Array.from(new Set([serverURL, ...corsOrigins])),
  collections: [
    // Editorial & Blog (Unchanged)
    Users,
    Media,
    Authors,
    Categories,
    Tags,
    Courses,
    Articles,
    // Portfolio
    Projects,
    Technologies,
    Experience,
    Education,
  ],
  globals: [
    SiteSettings,
    Resume,
  ],
  editor: lexicalEditor(),
  secret: resolvedPayloadSecret || 'dev-only-payload-secret-do-not-use-in-prod',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URI || process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/portfolio_cms',
    afterOpenConnection: async (adapter) => {
      try {
        const articlesCollection = adapter.connection.collection('articles')
        await articlesCollection.createIndex(
          { course: 1, pageNumber: 1 },
          {
            unique: true,
            partialFilterExpression: {
              course: { $exists: true, $ne: null },
              pageNumber: { $exists: true, $ne: null },
            },
          },
        )
      } catch (err) {
        console.warn('[CMS] Index setup warning:', err)
      }
    },
  }),
  sharp: sharp as unknown as NonNullable<Parameters<typeof buildConfig>[0]['sharp']>,
  plugins: [
    ...(process.env.CLOUDFLARE_R2_ACCESS_KEY_ID && r2Endpoint
      ? [
          s3Storage({
            collections: {
              media: {
                generateFileURL: ({ filename, prefix }) => {
                  const encodedFilename = encodeURIComponent(filename)
                  if (r2PublicDomain) {
                    const cleanDomain = r2PublicDomain.replace(/\/+$/, '')
                    return prefix
                      ? `${cleanDomain}/${prefix}/${encodedFilename}`
                      : `${cleanDomain}/${encodedFilename}`
                  }
                  return `/api/media/file/${encodedFilename}`
                },
                disablePayloadAccessControl: true,
              },
            },
            bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME || 'portfolio-assets',
            config: {
              credentials: {
                accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '',
              },
              region: 'auto',
              endpoint: r2Endpoint,
              forcePathStyle: true,
            },
          }),
        ]
      : []),
  ],
})

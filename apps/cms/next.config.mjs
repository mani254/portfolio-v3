import { withPayload } from '@payloadcms/next/withPayload'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadRootEnv, validateAppEnv } from '../../tools/scripts/validate-env.mjs'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

loadRootEnv(path.resolve(dirname, '../..'))

const isServerCommand =
  process.argv.includes('dev') || process.argv.includes('start')
if (isServerCommand) {
  validateAppEnv('cms', { exitOnError: true })
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

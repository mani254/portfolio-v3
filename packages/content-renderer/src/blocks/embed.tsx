import type { EmbedBlockData } from '../types.js'

export interface EmbedBlockProps {
  block: EmbedBlockData
  className?: string
}

const ALLOWED_EMBED_HOSTS: Record<string, string[]> = {
  codepen: ['codepen.io'],
  figma: ['figma.com', 'www.figma.com'],
  stackblitz: ['stackblitz.com'],
  spotify: ['open.spotify.com'],
  github_gist: ['gist.github.com'],
  twitter: ['twitter.com', 'x.com', 'platform.twitter.com'],
  other: [],
}

function isLocalOrPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true
  }
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(lower)
}

function isSafeEmbedUrl(provider: string, url: string): boolean {
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false
    }

    const allowed = ALLOWED_EMBED_HOSTS[provider] || []
    if (allowed.length === 0) {
      return parsed.protocol === 'https:' && !isLocalOrPrivateHost(parsed.hostname)
    }

    return allowed.some(
      (host) =>
        parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
    )
  } catch {
    return false
  }
}

export function EmbedBlock({ block, className = '' }: EmbedBlockProps) {
  if (!block?.url) {
    return null
  }

  const isSafe = isSafeEmbedUrl(block.provider, block.url)

  if (!isSafe) {
    return (
      <div className={`embed-block my-6 p-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-sm ${className}`}>
        <span>Unable to embed content from untrusted or invalid URL: </span>
        <span className="font-mono break-all">{block.url}</span>
      </div>
    )
  }

  const isTrustedProvider = (ALLOWED_EMBED_HOSTS[block.provider] || []).length > 0
  const sandboxPolicy = isTrustedProvider
    ? 'allow-scripts allow-same-origin allow-presentation allow-forms'
    : 'allow-scripts allow-presentation'

  return (
    <figure className={`embed-block my-8 max-w-4xl mx-auto overflow-hidden ${className}`}>
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 shadow-sm">
        <iframe
          src={block.url}
          title={block.caption || `${block.provider} embed`}
          sandbox={sandboxPolicy}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full border-0"
        />
      </div>

      {block.caption && (
        <figcaption className="mt-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
          {block.caption}
        </figcaption>
      )}
    </figure>
  )
}

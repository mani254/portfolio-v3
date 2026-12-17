import type { VideoBlockData } from '../types.js'
import { isSafeHttpUrl } from '../utils/url.js'

export interface VideoBlockProps {
  block: VideoBlockData
  className?: string
}

function getEmbedUrl(provider: string, videoUrl: string): string | null {
  if (!videoUrl) return null
  const trimmed = videoUrl.trim()

  try {
    if (provider === 'youtube') {
      let videoId: string | null = null
      if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
        videoId = trimmed
      } else {
        const parsed = new URL(trimmed)
        const host = parsed.hostname.toLowerCase()
        if (host === 'youtu.be' || host === 'www.youtu.be') {
          videoId = parsed.pathname.split('/').filter(Boolean)[0] || null
        } else if (
          host === 'youtube.com' ||
          host === 'www.youtube.com' ||
          host === 'm.youtube.com'
        ) {
          if (parsed.pathname.startsWith('/embed/')) {
            videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || null
          } else if (parsed.pathname.startsWith('/shorts/')) {
            videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || null
          } else {
            videoId = parsed.searchParams.get('v')
          }
        }
      }

      if (videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`
      }
    }

    if (provider === 'vimeo') {
      let vimeoId: string | null = null
      if (/^\d+$/.test(trimmed)) {
        vimeoId = trimmed
      } else {
        const parsed = new URL(trimmed)
        const host = parsed.hostname.toLowerCase()
        if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
          const match = parsed.pathname.match(/(\d+)$/)
          vimeoId = match?.[1] || null
        }
      }
      if (vimeoId) {
        return `https://player.vimeo.com/video/${vimeoId}`
      }
    }

    if (provider === 'cloudflare_stream') {
      let streamId: string | null = null
      if (/^[a-zA-Z0-9]{16,64}$/.test(trimmed)) {
        streamId = trimmed
      } else {
        const parsed = new URL(trimmed)
        const host = parsed.hostname.toLowerCase()
        if (host.endsWith('cloudflarestream.com') || host === 'iframe.videodelivery.net') {
          const candidate = parsed.pathname.split('/').filter(Boolean)[0] || null
          if (candidate && /^[a-zA-Z0-9]+$/.test(candidate)) {
            streamId = candidate
          }
        }
      }
      if (streamId) {
        return `https://iframe.videodelivery.net/${streamId}`
      }
    }
  } catch {
    return null
  }

  return null
}

export function VideoBlock({ block, className = '' }: VideoBlockProps) {
  if (!block?.videoUrl) {
    return null
  }

  const isDirectUrl = block.provider === 'direct_url'
  const safeDirectUrl = isDirectUrl && isSafeHttpUrl(block.videoUrl)
  const embedUrl = isDirectUrl ? null : getEmbedUrl(block.provider, block.videoUrl)
  const safeFallbackHref = isSafeHttpUrl(block.videoUrl) ? block.videoUrl : null

  return (
    <figure className={`video-block my-8 max-w-4xl mx-auto overflow-hidden ${className}`}>
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-black shadow-md">
        {safeDirectUrl ? (
          <video
            src={block.videoUrl}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-contain"
          >
            Your browser does not support the video tag.
          </video>
        ) : embedUrl ? (
          <iframe
            src={embedUrl}
            title={block.title || 'Video Player'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            className="h-full w-full border-0"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-4 text-center text-sm text-zinc-400">
            {safeFallbackHref ? (
              <a
                href={safeFallbackHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 underline"
              >
                Watch video: {block.title || block.videoUrl}
              </a>
            ) : (
              <span>Invalid or unsupported video URL: {block.videoUrl}</span>
            )}
          </div>
        )}
      </div>

      {(block.title || block.caption) && (
        <figcaption className="mt-2 text-center text-sm text-zinc-500 dark:text-zinc-400">
          {block.title && <strong className="text-zinc-700 dark:text-zinc-300">{block.title}: </strong>}
          {block.caption}
        </figcaption>
      )}
    </figure>
  )
}

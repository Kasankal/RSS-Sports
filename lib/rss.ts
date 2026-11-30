import Parser from "rss-parser"

export type ParsedStory = {
  externalId: string
  title: string
  body: string
  url: string | null
  imageUrl: string | null
  publishedAt: Date
}

type FeedItem = {
  title?: string
  link?: string
  guid?: string
  isoDate?: string
  pubDate?: string
  contentSnippet?: string
  content?: string
  enclosure?: { url?: string }
  mediaThumbnail?: unknown
  mediaContent?: unknown
}

const parser = new Parser<Record<string, never>, FeedItem>({
  timeout: 12000,
  headers: { "User-Agent": "RSS Sports/1.0" },
  customFields: {
    item: [
      ["media:thumbnail", "mediaThumbnail"],
      ["media:content", "mediaContent"],
    ],
  },
})

function clip(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max)
}

function plain(value: string): string {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function attrUrl(value: unknown): string | null {
  if (!value) return null
  if (Array.isArray(value)) return attrUrl(value[0])
  if (typeof value === "string") return value
  if (typeof value === "object") {
    const record = value as { $?: { url?: string }; url?: string }
    return record.$?.url || record.url || null
  }
  return null
}

export function sharperImage(url: string | null): string | null {
  if (!url) return null
  return url.replace(
    /^(https:\/\/ichef\.bbci\.co\.uk\/(?:ace\/standard|news|images\/ic)\/)\d+\//,
    "$11536/",
  )
}

function imageFrom(item: FeedItem): string | null {
  const direct =
    attrUrl(item.mediaThumbnail) || attrUrl(item.mediaContent) || item.enclosure?.url || null
  const raw = direct ?? item.content?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? null
  if (!raw) return null
  const absolute = raw.startsWith("//") ? `https:${raw}` : raw
  return sharperImage(absolute)
}

export async function loadFeed(url: string): Promise<ParsedStory[]> {
  const feed = await parser.parseURL(url)
  const stories: ParsedStory[] = []

  for (const item of feed.items) {
    const title = plain(item.title ?? "")
    const externalId = (item.guid || item.link || "").trim()
    if (!title || !externalId) continue
    const published = item.isoDate || item.pubDate
    const publishedAt = published ? new Date(published) : new Date()
    const link = item.link?.trim() || null
    const image = imageFrom(item)
    stories.push({
      externalId: clip(externalId, 512),
      title: clip(title, 500),
      body: clip(plain(item.contentSnippet || item.content || ""), 4000),
      url: link ? clip(link, 2000) : null,
      imageUrl: image ? clip(image, 2000) : null,
      publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
    })
  }

  return stories.slice(0, 15)
}

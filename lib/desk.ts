import type { Fixture, Standing, Topic } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { ensureFresh } from "@/lib/refresh"
import { sharperImage } from "@/lib/rss"
import { SPORTS } from "@/lib/sports"

export type Story = {
  id: number
  kind: string
  status: string
  userId: number | null
  hidden: boolean
  title: string
  body: string
  url: string | null
  imageUrl: string | null
  publishedAt: Date
  topicName: string
  topicSlug: string
  source: string
}

const storyInclude = { feed: true, topic: true, user: true } as const

const visible = { status: "published", hiddenAt: null }

type StoryRow = {
  id: number
  kind: string
  status: string
  userId: number | null
  hiddenAt: Date | null
  title: string
  body: string
  url: string | null
  imageUrl: string | null
  publishedAt: Date
  topic: { name: string; slug: string }
  feed: { title: string } | null
  user: { username: string } | null
}

function toStory(row: StoryRow): Story {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    userId: row.userId,
    hidden: row.hiddenAt !== null,
    title: row.title,
    body: row.body,
    url: row.url,
    imageUrl: sharperImage(row.imageUrl),
    publishedAt: row.publishedAt,
    topicName: row.topic.name,
    topicSlug: row.topic.slug,
    source: row.kind === "original" ? (row.user?.username ?? "Writer") : (row.feed?.title ?? "Feed"),
  }
}

function orderedTopics(topics: Topic[]): Topic[] {
  const order = new Map(SPORTS.map((sport, index) => [sport.slug, index]))
  return [...topics].sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99))
}

export async function loadBoardData(): Promise<{
  topics: Topic[]
  fixtures: Fixture[]
  standings: Standing[]
}> {
  await ensureFresh()
  const [topics, fixtures, standings] = await Promise.all([
    prisma.topic.findMany(),
    prisma.fixture.findMany({ orderBy: { kickoff: "asc" } }),
    prisma.standing.findMany({ orderBy: { position: "asc" } }),
  ])
  return { topics: orderedTopics(topics), fixtures, standings }
}

export async function storiesForTopic(topicId: number, take: number): Promise<Story[]> {
  const rows = await prisma.article.findMany({
    where: { topicId, ...visible },
    orderBy: { publishedAt: "desc" },
    take,
    include: storyInclude,
  })
  return rows.map(toStory)
}

export async function latestStories(take: number): Promise<Story[]> {
  const rows = await prisma.article.findMany({
    where: visible,
    orderBy: { publishedAt: "desc" },
    take,
    include: storyInclude,
  })
  return rows.map(toStory)
}

export async function searchStories(q: string): Promise<Story[]> {
  const needle = q.toLowerCase()
  const rows = await prisma.article.findMany({
    where: visible,
    orderBy: { publishedAt: "desc" },
    take: 400,
    include: storyInclude,
  })
  return rows
    .filter((row) => row.title.toLowerCase().includes(needle) || row.body.toLowerCase().includes(needle))
    .slice(0, 30)
    .map(toStory)
}

export async function storyById(id: number): Promise<Story | null> {
  const row = await prisma.article.findUnique({ where: { id }, include: storyInclude })
  return row ? toStory(row) : null
}

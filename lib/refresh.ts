import { loadFixtures, loadStandings } from "@/lib/board"
import { scorePredictions } from "@/lib/league"
import { prisma } from "@/lib/prisma"
import { loadFeed } from "@/lib/rss"
import { SPORTS } from "@/lib/sports"

const STORY_TTL = 6 * 60 * 60 * 1000
const BOARD_TTL = 30 * 60 * 1000

let gate: Promise<void> | null = null

async function seedTopics(): Promise<void> {
  for (const sport of SPORTS) {
    const topic = await prisma.topic.upsert({
      where: { slug: sport.slug },
      update: { name: sport.name },
      create: { name: sport.name, slug: sport.slug },
    })
    for (const feed of sport.feeds) {
      await prisma.feed.upsert({
        where: { url: feed.url },
        update: { title: feed.title, topicId: topic.id },
        create: { title: feed.title, url: feed.url, topicId: topic.id },
      })
    }
  }
}

async function refreshStories(): Promise<number> {
  const feeds = await prisma.feed.findMany()
  const parsed = await Promise.all(
    feeds.map(async (feed) => {
      try {
        const items = await loadFeed(feed.url)
        return { feed, items }
      } catch (error) {
        console.error(`Feed failed: ${feed.url}`, error)
        return { feed, items: [] }
      }
    }),
  )

  let saved = 0
  for (const { feed, items } of parsed) {
    for (const item of items) {
      await prisma.article.upsert({
        where: { feedId_externalId: { feedId: feed.id, externalId: item.externalId } },
        update: {
          title: item.title,
          body: item.body,
          url: item.url,
          imageUrl: item.imageUrl,
          publishedAt: item.publishedAt,
          topicId: feed.topicId,
        },
        create: {
          kind: "sourced",
          status: "published",
          feedId: feed.id,
          topicId: feed.topicId,
          externalId: item.externalId,
          title: item.title,
          body: item.body,
          url: item.url,
          imageUrl: item.imageUrl,
          publishedAt: item.publishedAt,
        },
      })
      saved += 1
    }
    if (items.length > 0) {
      await prisma.feed.update({ where: { id: feed.id }, data: { fetchedAt: new Date() } })
    }
  }

  if (saved > 0) {
    await prisma.sync.upsert({
      where: { id: 1 },
      update: { storiesAt: new Date() },
      create: { id: 1, storiesAt: new Date() },
    })
  }
  return saved
}

async function refreshBoard(): Promise<void> {
  const [fixtures, standings] = await Promise.all([loadFixtures(), loadStandings()])
  if (fixtures.length > 0) {
    await prisma.$transaction([
      prisma.fixture.deleteMany(),
      prisma.fixture.createMany({ data: fixtures }),
    ])
    await scorePredictions(await prisma.fixture.findMany({ where: { status: "post" } }))
  }
  if (standings.length > 0) {
    await prisma.$transaction([
      prisma.standing.deleteMany(),
      prisma.standing.createMany({ data: standings }),
    ])
  }
  if (fixtures.length > 0 || standings.length > 0) {
    await prisma.sync.upsert({
      where: { id: 1 },
      update: { boardAt: new Date() },
      create: { id: 1, boardAt: new Date() },
    })
  }
}

export async function refreshFeed(feedId: number): Promise<number> {
  const feed = await prisma.feed.findUnique({ where: { id: feedId } })
  if (!feed) throw new Error("That feed is not on file.")
  const items = await loadFeed(feed.url)
  for (const item of items) {
    await prisma.article.upsert({
      where: { feedId_externalId: { feedId: feed.id, externalId: item.externalId } },
      update: {
        title: item.title,
        body: item.body,
        url: item.url,
        imageUrl: item.imageUrl,
        publishedAt: item.publishedAt,
        topicId: feed.topicId,
      },
      create: {
        kind: "sourced",
        status: "published",
        feedId: feed.id,
        topicId: feed.topicId,
        externalId: item.externalId,
        title: item.title,
        body: item.body,
        url: item.url,
        imageUrl: item.imageUrl,
        publishedAt: item.publishedAt,
      },
    })
  }
  if (items.length > 0) {
    await prisma.feed.update({ where: { id: feed.id }, data: { fetchedAt: new Date() } })
  }
  return items.length
}

export async function refreshAll(): Promise<void> {
  await seedTopics()
  const stories = await refreshStories()
  await refreshBoard()
  console.log(`RSS Sports refreshed ${stories} stories`)
}

async function refreshIfStale(): Promise<void> {
  await seedTopics()
  const sync = await prisma.sync.findUnique({ where: { id: 1 } })
  const now = Date.now()
  const storiesStale = !sync?.storiesAt || now - sync.storiesAt.getTime() > STORY_TTL
  const boardStale = !sync?.boardAt || now - sync.boardAt.getTime() > BOARD_TTL
  if (storiesStale) await refreshStories()
  if (boardStale) await refreshBoard()
}

export function ensureFresh(): Promise<void> {
  if (!gate) {
    gate = refreshIfStale().finally(() => {
      gate = null
    })
  }
  return gate
}

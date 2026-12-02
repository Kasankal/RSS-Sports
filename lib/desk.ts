import type { Fixture, Standing, Topic } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { ensureFresh } from "@/lib/refresh"
import { sharperImage } from "@/lib/rss"
import { SPORTS } from "@/lib/sports"
import { mentions, TEAM_SPORTS, teamTerms, type TeamRef, type TeamSport } from "@/lib/teams"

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

export async function storiesAboutTeams(teams: TeamRef[], take: number): Promise<Story[]> {
  if (teams.length === 0) return []
  const sports = [...new Set(teams.map((team) => team.sport))]
  const rows = await prisma.article.findMany({
    where: { ...visible, topic: { slug: { in: sports } } },
    orderBy: { publishedAt: "desc" },
    take: 400,
    include: storyInclude,
  })
  const scored = rows.flatMap((row) => {
    const text = `${row.title} ${row.body}`
    const hits = teams.filter(
      (team) => team.sport === row.topic.slug && mentions(text, teamTerms(team.sport, team.team)),
    ).length
    return hits > 0 ? [{ row, hits }] : []
  })
  return scored
    .sort((a, b) => b.hits - a.hits || b.row.publishedAt.getTime() - a.row.publishedAt.getTime())
    .slice(0, take)
    .map(({ row }) => toStory(row))
}

export async function storiesAroundRace(kickoff: Date, take: number): Promise<Story[]> {
  const day = 24 * 60 * 60 * 1000
  const rows = await prisma.article.findMany({
    where: {
      ...visible,
      topic: { slug: "formula-1" },
      publishedAt: { gte: new Date(kickoff.getTime() - 5 * day), lte: new Date(kickoff.getTime() + 4 * day) },
    },
    orderBy: { publishedAt: "desc" },
    take,
    include: storyInclude,
  })
  return rows.map(toStory)
}

export async function teamChoices(): Promise<{ sport: TeamSport; teams: string[] }[]> {
  const fixtures = await prisma.fixture.findMany({
    where: { sport: { in: [...TEAM_SPORTS] } },
    select: { sport: true, home: true, away: true },
  })
  return TEAM_SPORTS.map((sport) => {
    const names = new Set<string>()
    for (const fixture of fixtures) {
      if (fixture.sport !== sport) continue
      if (fixture.home) names.add(fixture.home)
      if (fixture.away) names.add(fixture.away)
    }
    return { sport, teams: [...names].sort((a, b) => a.localeCompare(b)) }
  })
}

export function fixtureHasTeam(fixture: Fixture, teams: TeamRef[]): boolean {
  return teams.some((team) => team.sport === fixture.sport && (fixture.home === team.team || fixture.away === team.team))
}

export async function storiesSince(since: Date, take: number): Promise<Story[]> {
  const rows = await prisma.article.findMany({
    where: { ...visible, createdAt: { gt: since } },
    orderBy: { publishedAt: "desc" },
    take,
    include: storyInclude,
  })
  return rows.map(toStory)
}

export async function countsSince(since: Date): Promise<{ name: string; slug: string; count: number }[]> {
  const [groups, topics] = await Promise.all([
    prisma.article.groupBy({
      by: ["topicId"],
      where: { ...visible, createdAt: { gt: since } },
      _count: { _all: true },
    }),
    prisma.topic.findMany(),
  ])
  const counts = new Map(groups.map((group) => [group.topicId, group._count._all]))
  return orderedTopics(topics)
    .map((topic) => ({ name: topic.name, slug: topic.slug, count: counts.get(topic.id) ?? 0 }))
    .filter((topic) => topic.count > 0)
}

export async function storyById(id: number): Promise<Story | null> {
  const row = await prisma.article.findUnique({ where: { id }, include: storyInclude })
  return row ? toStory(row) : null
}

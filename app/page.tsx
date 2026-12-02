import type { Fixture } from "@prisma/client"
import { connection } from "next/server"
import { Suspense } from "react"
import { AwayDigest } from "@/components/away-digest"
import { MyTeams } from "@/components/my-teams"
import { Rail } from "@/components/rail"
import { StoryBand, StoryList } from "@/components/stories"
import { Ticker } from "@/components/ticker"
import { currentUser } from "@/lib/auth"
import { visitWindow } from "@/lib/away"
import {
  countsSince,
  fixtureHasTeam,
  latestStories,
  loadBoardData,
  searchStories,
  storiesAboutTeams,
  storiesForTopic,
  storiesSince,
} from "@/lib/desk"
import { leaders, weekStart } from "@/lib/league"
import type { TeamRef } from "@/lib/teams"
import { prisma } from "@/lib/prisma"

function Loading() {
  return <p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Pulling the line…</p>
}

async function awaySummary(userId: number, since: Date, fixtures: Fixture[], teams: TeamRef[]) {
  const [counts, stories, settled] = await Promise.all([
    countsSince(since),
    storiesSince(since, 4),
    prisma.prediction.aggregate({
      where: { userId, scoredAt: { gt: since } },
      _sum: { points: true },
      _count: { _all: true },
    }),
  ])
  const finished = fixtures
    .filter((fixture) => fixture.status === "post" && fixture.kickoff >= since)
    .sort((a, b) => b.kickoff.getTime() - a.kickoff.getTime())
  const mine = finished.filter((fixture) => fixtureHasTeam(fixture, teams))
  const rest = finished.filter((fixture) => !fixtureHasTeam(fixture, teams))
  return {
    since,
    results: [...mine, ...rest].slice(0, 8),
    followedIds: new Set(mine.map((fixture) => fixture.id)),
    counts,
    stories,
    points: settled._sum.points ?? 0,
    picks: settled._count._all,
  }
}

async function HomeBoard({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection()
  const { q = "" } = await searchParams
  const query = q.trim()
  const { topics, fixtures, standings } = await loadBoardData()
  const latest = await latestStories(8)
  const results = query ? await searchStories(query) : []
  const user = query ? null : await currentUser()
  const teams = user
    ? await prisma.follow.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } })
    : []
  const teamFixtures = fixtures.filter((fixture) => fixtureHasTeam(fixture, teams)).slice(0, 6)
  const teamStories = await storiesAboutTeams(teams, 6)
  const since = user ? await visitWindow(user.id) : null
  const away = user && since ? await awaySummary(user.id, since, fixtures, teams) : null
  const weekLeaders = await leaders(weekStart(), 5)
  const sections = query
    ? []
    : (
        await Promise.all(
          topics.map(async (topic) => ({
            topic,
            stories: await storiesForTopic(topic.id, 4),
          })),
        )
      ).filter((section) => section.stories.length > 0)

  const now = Date.now()
  const horizon = now + 36 * 60 * 60 * 1000
  const ticker = fixtures
    .filter((fixture) => fixture.status === "in" || (fixture.kickoff.getTime() >= now - 3 * 60 * 60 * 1000 && fixture.kickoff.getTime() <= horizon))
    .slice(0, 14)

  return (
    <>
      <Ticker fixtures={ticker} />
      <div className="mx-auto grid max-w-[1600px] gap-8 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">The line</p>
          <h1 className="font-display text-5xl font-semibold tracking-wide text-chalk">
            {query ? "Search" : "Latest"}
          </h1>
          {query ? (
            <div className="mt-6">
              <StoryList stories={results} />
            </div>
          ) : null}
          {away ? (
            <div className="mt-6">
              <AwayDigest {...away} />
            </div>
          ) : null}
          {!query && user ? (
            <div className="mt-6">
              <MyTeams teams={teams} fixtures={teamFixtures} stories={teamStories} />
            </div>
          ) : null}
          {query ? null : sections.length === 0 ? (
            <p className="mt-6 text-muted">Nothing on the line yet. Use Update line in the rail.</p>
          ) : (
            <div className="mt-6 flex flex-col gap-8">
              {sections.map((section) => (
                <StoryBand
                  key={section.topic.id}
                  name={section.topic.name}
                  slug={section.topic.slug}
                  stories={section.stories}
                />
              ))}
            </div>
          )}
        </div>
        <Rail fixtures={fixtures} standings={standings} latest={latest} leaders={weekLeaders} />
      </div>
    </>
  )
}

export default function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <HomeBoard searchParams={searchParams} />
    </Suspense>
  )
}

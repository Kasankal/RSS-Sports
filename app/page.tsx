import { connection } from "next/server"
import { Suspense } from "react"
import { Rail } from "@/components/rail"
import { StoryBand, StoryList } from "@/components/stories"
import { Ticker } from "@/components/ticker"
import { latestStories, loadBoardData, searchStories, storiesForTopic } from "@/lib/desk"

function Loading() {
  return <p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Pulling the line…</p>
}

async function HomeBoard({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection()
  const { q = "" } = await searchParams
  const query = q.trim()
  const { topics, fixtures, standings } = await loadBoardData()
  const latest = await latestStories(8)
  const results = query ? await searchStories(query) : []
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
          ) : sections.length === 0 ? (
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
        <Rail fixtures={fixtures} standings={standings} latest={latest} />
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
